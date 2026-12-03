<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Config\Database;
use App\Helpers\Response;
use App\Helpers\Security;

class AuthMiddleware
{
    private static ?array $cachedAuth = null;

    public static function resetCache(): void
    {
        self::$cachedAuth = null;
    }

    /**
     * Extracts raw bearer or cookie token and whether cookie auth was used.
     * @return array{token: string|null, viaCookie: bool}
     */
    public static function extractToken(?string $preferredPortal = null): array
    {
        $authHeader = $_SERVER['HTTP_AUTHORIZATION']
            ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
            ?? '';

        if (is_string($authHeader) && preg_match('/^Bearer\s+([a-f0-9]{32,128})$/i', trim($authHeader), $m)) {
            return ['token' => $m[1], 'viaCookie' => false];
        }

        $portalHeader = strtolower(trim((string)($_SERVER['HTTP_X_PORTAL'] ?? $preferredPortal ?? '')));

        if ($portalHeader === 'reader' && !empty($_COOKIE['libra_reader_token'])) {
            return ['token' => (string)$_COOKIE['libra_reader_token'], 'viaCookie' => true];
        }

        if (!empty($_COOKIE['libra_staff_token'])) {
            return ['token' => (string)$_COOKIE['libra_staff_token'], 'viaCookie' => true];
        }

        if (!empty($_COOKIE['libra_reader_token'])) {
            return ['token' => (string)$_COOKIE['libra_reader_token'], 'viaCookie' => true];
        }

        return ['token' => null, 'viaCookie' => false];
    }

    public static function authenticate(array $config = [], ?string $preferredPortal = null): ?array
    {
        $extracted = self::extractToken($preferredPortal);
        $rawToken = $extracted['token'];
        if (!$rawToken) {
            return null;
        }

        $pdo = Database::getConnection();
        $tokenHash = Security::hashToken($rawToken);

        $stmt = $pdo->prepare(
            "SELECT id, actor_type, actor_id, csrf_token, expires_at
             FROM user_sessions
             WHERE token_hash = ? AND expires_at > ?
             LIMIT 1"
        );
        $stmt->execute([$tokenHash, Security::utcNow()]);
        $session = $stmt->fetch();

        if (!$session) {
            return null;
        }

        // Enforce CSRF check for cookie-based mutating requests
        $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
        $csrfEnabled = $config['csrf_enabled'] ?? true;
        if ($extracted['viaCookie'] && $csrfEnabled && in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
            $csrfHeader = (string)($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
            if ($csrfHeader === '' || !hash_equals((string)$session['csrf_token'], $csrfHeader)) {
                Response::error('CSRF təhlükəsizlik təsdiqi uğursuz oldu. Səhifəni yeniləyib təkrar cəhd edin.', 403);
            }
        }

        if ($session['actor_type'] === 'user') {
            $userStmt = $pdo->prepare(
                "SELECT u.id, u.email, u.first_name, u.last_name, u.phone, u.category, u.department,
                        u.status, u.role_id, r.slug AS role_slug, r.name AS role_name
                 FROM users u
                 INNER JOIN roles r ON r.id = u.role_id
                 WHERE u.id = ?
                 LIMIT 1"
            );
            $userStmt->execute([$session['actor_id']]);
            $user = $userStmt->fetch();
            if (!$user || $user['status'] !== 'active') {
                return null;
            }

            $permStmt = $pdo->prepare(
                "SELECT p.slug
                 FROM permissions p
                 INNER JOIN role_permissions rp ON rp.permission_id = p.id
                 WHERE rp.role_id = ?"
            );
            $permStmt->execute([$user['role_id']]);
            $permissions = array_column($permStmt->fetchAll(), 'slug');

            $auth = [
                'actorType' => 'user',
                'sessionId' => (int)$session['id'],
                'tokenHash' => $tokenHash,
                'csrfToken' => $session['csrf_token'],
                'id' => $user['id'],
                'email' => $user['email'],
                'firstName' => $user['first_name'],
                'lastName' => $user['last_name'],
                'phone' => $user['phone'] ?? '',
                'category' => $user['category'],
                'department' => $user['department'] ?? '',
                'role' => $user['role_slug'],
                'roleName' => $user['role_name'],
                'status' => $user['status'],
                'permissions' => $permissions,
            ];
            self::$cachedAuth = $auth;
            return $auth;
        }

        // Reader actor
        $readerStmt = $pdo->prepare(
            "SELECT id, ticket_number, first_name, last_name, father_name, category, role,
                    access_role, department, specialty, course_year, position, phone, email,
                    max_book_limit, status, registered_date
             FROM readers
             WHERE id = ?
             LIMIT 1"
        );
        $readerStmt->execute([$session['actor_id']]);
        $reader = $readerStmt->fetch();
        if (!$reader || in_array($reader['status'], ['blocked', 'Bloklanıb'], true)) {
            return null;
        }

        $auth = [
            'actorType' => 'reader',
            'sessionId' => (int)$session['id'],
            'tokenHash' => $tokenHash,
            'csrfToken' => $session['csrf_token'],
            'id' => $reader['id'],
            'ticketNumber' => $reader['ticket_number'],
            'email' => $reader['email'] ?? '',
            'firstName' => $reader['first_name'],
            'lastName' => $reader['last_name'],
            'category' => $reader['category'],
            'readerRole' => $reader['role'],
            'department' => $reader['department'],
            'phone' => $reader['phone'],
            'maxBookLimit' => (int)$reader['max_book_limit'],
            'role' => 'reader',
            'roleName' => 'Oxucu',
            'status' => $reader['status'],
            'permissions' => ['books.view', 'digital.view'],
        ];
        self::$cachedAuth = $auth;
        return $auth;
    }

    public static function requireAuth(array $config = [], ?string $preferredPortal = null): array
    {
        $auth = self::authenticate($config, $preferredPortal);
        if (!$auth) {
            Response::error('Sessiya tapılmadı və ya müddəti bitib. Zəhmət olmasa daxil olun.', 401);
        }
        return $auth;
    }

    public static function requireStaff(array $config = []): array
    {
        $auth = self::requireAuth($config, 'admin');
        if ($auth['actorType'] !== 'user' || !in_array($auth['role'], ['admin', 'librarian', 'readonly'], true)) {
            Response::error('Bu əməliyyat üçün kitabxana əməkdaşı səlahiyyəti tələb olunur.', 403);
        }
        return $auth;
    }

    public static function requirePermission(string $permission, array $config = []): array
    {
        $auth = self::requireAuth($config, 'admin');
        if ($auth['role'] === 'admin') {
            return $auth;
        }
        if (!in_array($permission, $auth['permissions'] ?? [], true)) {
            Response::error('Bu əməliyyatı icra etmək üçün icazəniz yoxdur.', 403);
        }
        return $auth;
    }

    public static function requireAdmin(array $config = []): array
    {
        $auth = self::requireStaff($config);
        if ($auth['role'] !== 'admin') {
            Response::error('Bu əməliyyat yalnız sistem administratoru üçündür.', 403);
        }
        return $auth;
    }
}
