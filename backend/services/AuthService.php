<?php
declare(strict_types=1);

namespace App\Services;

use App\Config\Database;
use App\Helpers\Logger;
use App\Helpers\Security;
use App\Middleware\RateLimitMiddleware;
use App\Models\ReaderModel;
use App\Models\UserModel;
use RuntimeException;

class AuthService
{
    public static function loginStaff(string $email, string $password, array $config): array
    {
        $cleanEmail = strtolower(trim($email));
        RateLimitMiddleware::checkLoginLimit(
            $cleanEmail,
            (int)($config['rate_limit_login_max'] ?? 10),
            (int)($config['rate_limit_login_window'] ?? 900)
        );

        $user = UserModel::findByEmail($cleanEmail);
        if (!$user || !password_verify($password, (string)$user['password_hash'])) {
            RateLimitMiddleware::recordAttempt($cleanEmail, false);
            throw new RuntimeException('E-poçt və ya şifrə yanlışdır.', 401);
        }

        if ($user['status'] !== 'active') {
            RateLimitMiddleware::recordAttempt($cleanEmail, false);
            throw new RuntimeException('Hesabınız aktiv deyil və ya bloklanıb.', 403);
        }

        if (!in_array($user['role_slug'], ['admin', 'librarian', 'readonly'], true)) {
            RateLimitMiddleware::recordAttempt($cleanEmail, false);
            throw new RuntimeException('Giriş icazəsi yoxdur. Bu portal yalnız kitabxana əməkdaşları üçündür.', 403);
        }

        RateLimitMiddleware::recordAttempt($cleanEmail, true);

        $pdo = Database::getConnection();
        $pdo->prepare('UPDATE users SET last_login_at = ? WHERE id = ?')
            ->execute([Security::utcNow(), $user['id']]);

        $session = self::createSession('user', $user['id'], $config);
        Security::setAuthCookie('libra_staff_token', $session['token'], (int)($config['session_lifetime'] ?? 432000), true);

        $permStmt = $pdo->prepare(
            "SELECT p.slug
             FROM permissions p
             INNER JOIN role_permissions rp ON rp.permission_id = p.id
             WHERE rp.role_id = ?"
        );
        $permStmt->execute([$user['role_id']]);
        $permissions = array_column($permStmt->fetchAll(), 'slug');

        $profile = UserModel::mapSafeProfile($user);
        $profile['permissions'] = $permissions;

        ActivityService::log(
            ['actorType' => 'user', 'id' => $user['id'], 'firstName' => $user['first_name'], 'lastName' => $user['last_name']],
            'login',
            'user',
            $user['id'],
            $user['email']
        );

        return [
            'token' => $session['token'],
            'csrfToken' => $session['csrfToken'],
            'expiresAt' => $session['expiresAt'],
            'user' => $profile,
        ];
    }

    public static function loginReader(string $identifier, string $password, array $config): array
    {
        $cleanId = trim($identifier);
        $lookupKey = strtolower($cleanId);

        RateLimitMiddleware::checkLoginLimit(
            $lookupKey,
            (int)($config['rate_limit_login_max'] ?? 10),
            (int)($config['rate_limit_login_window'] ?? 900)
        );

        $pdo = Database::getConnection();
        if (str_contains($cleanId, '@')) {
            $stmt = $pdo->prepare('SELECT * FROM readers WHERE LOWER(email) = ? LIMIT 1');
            $stmt->execute([$lookupKey]);
        } else {
            $stmt = $pdo->prepare('SELECT * FROM readers WHERE UPPER(ticket_number) = ? LIMIT 1');
            $stmt->execute([strtoupper($cleanId)]);
        }
        $reader = $stmt->fetch();

        if (!$reader) {
            RateLimitMiddleware::recordAttempt($lookupKey, false);
            throw new RuntimeException('Bu e-poçt ünvanı ilə qeydiyyatdan keçmiş oxucu tapılmadı.', 401);
        }

        if (in_array($reader['status'], ['blocked', 'Bloklanıb'], true)) {
            RateLimitMiddleware::recordAttempt($lookupKey, false);
            throw new RuntimeException('Hesabınız kitabxana administratoru tərəfindən bloklanıb.', 403);
        }

        $storedHash = (string)($reader['password_hash'] ?? '');
        if ($storedHash === '') {
            RateLimitMiddleware::recordAttempt($lookupKey, false);
            throw new RuntimeException('Bu hesab üçün şifrə təyin edilməyib. Zəhmət olmasa kitabxanaçı ilə əlaqə saxlayın.', 401);
        }

        if (!password_verify($password, $storedHash)) {
            RateLimitMiddleware::recordAttempt($lookupKey, false);
            throw new RuntimeException('E-poçt və ya şifrə yanlışdır.', 401);
        }

        RateLimitMiddleware::recordAttempt($lookupKey, true);

        $session = self::createSession('reader', $reader['id'], $config);
        Security::setAuthCookie('libra_reader_token', $session['token'], (int)($config['session_lifetime'] ?? 432000), true);

        $mapped = ReaderModel::mapRow($reader);
        return [
            'token' => $session['token'],
            'csrfToken' => $session['csrfToken'],
            'expiresAt' => $session['expiresAt'],
            'reader' => $mapped,
        ];
    }

    public static function registerReader(array $input): array
    {
        $pdo = Database::getConnection();
        $firstName = Security::sanitizeString($input['firstName'] ?? '');
        $lastName = Security::sanitizeString($input['lastName'] ?? '');
        $phone = Security::sanitizeString($input['phone'] ?? '');
        $email = strtolower(Security::sanitizeString($input['email'] ?? ''));
        $department = Security::sanitizeString($input['department'] ?? '');
        $category = ($input['category'] ?? 'Tələbə') === 'Müəllim' ? 'Müəllim' : 'Tələbə';
        $role = $category === 'Müəllim' ? 'teacher' : 'student';
        $password = (string)($input['password'] ?? '');

        $pdo->beginTransaction();
        try {
            $dup = $pdo->prepare('SELECT id FROM readers WHERE LOWER(email) = ? LIMIT 1');
            $dup->execute([$email]);
            if ($dup->fetch()) {
                throw new RuntimeException('Bu e-poçt ünvanı ilə artıq qeydiyyatdan keçilib.', 409);
            }

            $ticketNumber = ReaderModel::generateNextTicketNumber();
            $readerId = Security::generateId('reader');
            $passwordHash = password_hash($password, PASSWORD_DEFAULT);
            $maxBookLimit = $category === 'Müəllim' ? 10 : 5;
            $today = Security::bakuToday();
            $now = Security::utcNow();

            $stmt = $pdo->prepare(
                "INSERT INTO readers
                 (id, ticket_number, first_name, last_name, category, role, access_role,
                  department, phone, email, password_hash, max_book_limit, status,
                  registered_date, notes, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, 'reader', ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)"
            );
            $stmt->execute([
                $readerId,
                $ticketNumber,
                $firstName,
                $lastName,
                $category,
                $role,
                $department !== '' ? $department : ($category === 'Müəllim' ? 'Pedaqoji heyət' : 'Tələbə qrupu'),
                $phone,
                $email,
                $passwordHash,
                $maxBookLimit,
                $today,
                'Onlayn oxucu portalından qeydiyyat (Təsdiq gözləyir)',
                $now,
                $now,
            ]);

            ActivityService::log(
                ['actorType' => 'reader', 'id' => $readerId, 'firstName' => $firstName, 'lastName' => $lastName],
                'reader.register',
                'reader',
                $readerId,
                "{$firstName} {$lastName} ({$ticketNumber})",
                ['ticketNumber' => $ticketNumber],
                'Yeni oxucu'
            );

            $pdo->commit();
            return [
                'id' => $readerId,
                'ticketNumber' => $ticketNumber,
                'status' => 'pending',
                'reader' => ReaderModel::findById($readerId),
            ];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function createSession(string $actorType, string $actorId, array $config): array
    {
        $pdo = Database::getConnection();
        $rawToken = Security::generateToken(32);
        $tokenHash = Security::hashToken($rawToken);
        $csrfToken = Security::generateToken(24);
        $ttl = max(3600, (int)($config['token_lifetime'] ?? 432000));
        $expiresAt = gmdate('Y-m-d H:i:s', time() + $ttl);
        $now = Security::utcNow();

        $stmt = $pdo->prepare(
            "INSERT INTO user_sessions
             (actor_type, actor_id, token_hash, csrf_token, ip_address, user_agent, expires_at, last_active_at, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
        );
        $stmt->execute([
            $actorType,
            $actorId,
            $tokenHash,
            $csrfToken,
            Security::getClientIp(),
            Security::getUserAgent(),
            $expiresAt,
            $now,
            $now,
        ]);

        // Cleanup expired sessions occasionally
        if (random_int(1, 20) === 1) {
            $pdo->prepare('DELETE FROM user_sessions WHERE expires_at <= ?')->execute([$now]);
        }

        return [
            'token' => $rawToken,
            'csrfToken' => $csrfToken,
            'expiresAt' => Security::toIsoUtc($expiresAt),
        ];
    }

    public static function logout(?string $tokenHash, string $portal = 'admin'): void
    {
        if ($tokenHash) {
            $pdo = Database::getConnection();
            $pdo->prepare('DELETE FROM user_sessions WHERE token_hash = ?')->execute([$tokenHash]);
        }

        if ($portal === 'reader') {
            Security::setAuthCookie('libra_reader_token', '', 0, true);
        } else {
            Security::setAuthCookie('libra_staff_token', '', 0, true);
        }
    }

    public static function createOrUpdateStaffUser(
        string $email,
        string $password,
        string $firstName,
        string $lastName,
        string $roleSlug = 'admin',
        string $phone = ''
    ): array {
        $pdo = Database::getConnection();
        $cleanEmail = strtolower(trim($email));
        if (!in_array($roleSlug, ['admin', 'librarian', 'readonly'], true)) {
            throw new RuntimeException('Etibarsız rol seçildi.', 400);
        }

        $roleStmt = $pdo->prepare('SELECT id, slug FROM roles WHERE slug = ? LIMIT 1');
        $roleStmt->execute([$roleSlug]);
        $role = $roleStmt->fetch();
        if (!$role) {
            throw new RuntimeException('Rol bazada tapılmadı. Əvvəlcə seed.sql faylını idxal edin.', 500);
        }

        $passwordHash = password_hash($password, PASSWORD_DEFAULT);
        $now = Security::utcNow();
        $existing = UserModel::findByEmail($cleanEmail);

        if ($existing) {
            $upd = $pdo->prepare(
                "UPDATE users
                 SET role_id = ?, role_slug = ?, password_hash = ?, first_name = ?, last_name = ?,
                     phone = ?, status = 'active', updated_at = ?
                 WHERE id = ?"
            );
            $upd->execute([
                $role['id'],
                $role['slug'],
                $passwordHash,
                $firstName,
                $lastName,
                $phone,
                $now,
                $existing['id'],
            ]);
            $user = UserModel::findById($existing['id']);
            Logger::info('Staff user updated', ['email' => $cleanEmail, 'role' => $roleSlug]);
            return UserModel::mapSafeProfile($user);
        }

        $userId = Security::generateId('usr');
        $ins = $pdo->prepare(
            "INSERT INTO users
             (id, role_id, role_slug, email, password_hash, first_name, last_name, phone, category, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Müəllim', 'active', ?, ?)"
        );
        $ins->execute([
            $userId,
            $role['id'],
            $role['slug'],
            $cleanEmail,
            $passwordHash,
            $firstName,
            $lastName,
            $phone,
            $now,
            $now,
        ]);

        $user = UserModel::findById($userId);
        Logger::info('Staff user created', ['email' => $cleanEmail, 'role' => $roleSlug]);
        return UserModel::mapSafeProfile($user);
    }
}
