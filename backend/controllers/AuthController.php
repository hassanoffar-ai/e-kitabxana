<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\Response;
use App\Helpers\Validator;
use App\Middleware\AuthMiddleware;
use App\Services\AuthService;

class AuthController
{
    public static function login(array $config): void
    {
        $body = Validator::jsonBody();
        $portal = strtolower(trim((string)($body['portal'] ?? $body['requestedPortal'] ?? 'admin')));
        $email = trim((string)($body['email'] ?? $body['identifier'] ?? ''));
        $password = (string)($body['password'] ?? '');

        if ($email === '' || $password === '') {
            Response::error('Zəhmət olmasa e-poçt və şifrəni daxil edin.', 400);
        }

        if ($portal === 'reader' || $portal === 'oxucu') {
            $result = AuthService::loginReader($email, $password, $config);
            Response::success($result, 'Oxucu portalına uğurla daxil oldunuz.');
        }

        $result = AuthService::loginStaff($email, $password, $config);
        Response::success($result, 'Uğurla daxil oldunuz.');
    }

    public static function readerLogin(array $config): void
    {
        $body = Validator::jsonBody();
        $identifier = trim((string)($body['email'] ?? $body['identifier'] ?? ''));
        $password = (string)($body['password'] ?? '');

        if ($identifier === '' || $password === '') {
            Response::error('Zəhmət olmasa e-poçt və şifrəni daxil edin.', 400);
        }

        $result = AuthService::loginReader($identifier, $password, $config);
        Response::success($result, 'Oxucu portalına uğurla daxil oldunuz.');
    }

    public static function register(): void
    {
        $body = Validator::jsonBody();
        $errors = Validator::requireFields($body, [
            'firstName' => 'Ad',
            'lastName' => 'Soyad',
            'phone' => 'Mobil telefon',
            'email' => 'E-poçt',
            'department' => 'Qrup və ya Şöbə',
            'password' => 'Şifrə',
        ]);

        if (mb_strlen(trim((string)($body['firstName'] ?? '')), 'UTF-8') < 2) {
            $errors['firstName'] = 'Ad minimum 2 simvoldan ibarət olmalıdır.';
        }
        if (mb_strlen(trim((string)($body['lastName'] ?? '')), 'UTF-8') < 2) {
            $errors['lastName'] = 'Soyad minimum 2 simvoldan ibarət olmalıdır.';
        }
        if (strlen(trim((string)($body['phone'] ?? ''))) < 9) {
            $errors['phone'] = 'Düzgün mobil telefon nömrəsi daxil edin (məs: +994 50 123 45 67).';
        }
        if (!Validator::validateEmail($body['email'] ?? null)) {
            $errors['email'] = 'Düzgün e-poçt formatı daxil edin.';
        }
        $password = (string)($body['password'] ?? '');
        if (strlen($password) < 6) {
            $errors['password'] = 'Şifrə minimum 6 simvoldan ibarət olmalıdır.';
        }
        if (isset($body['confirmPassword']) && $password !== (string)$body['confirmPassword']) {
            $errors['confirmPassword'] = 'Şifrə və şifrənin təkrarı bir-biri ilə uyğun gəlmir.';
        }

        if (!empty($errors)) {
            Response::error(reset($errors), 422, $errors);
        }

        $result = AuthService::registerReader($body);
        Response::success(
            $result,
            'Qeydiyyat tamamlandı! Hesabınız kitabxanaçı təsdiqindən sonra aktivləşəcək.',
            201
        );
    }

    public static function logout(array $config, string $portal = 'admin'): void
    {
        $auth = AuthMiddleware::authenticate($config, $portal);
        AuthService::logout($auth['tokenHash'] ?? null, $portal);
        Response::success([], 'Uğurla çıxış edildi.');
    }

    public static function me(array $config): void
    {
        $portal = $_GET['portal'] ?? ($_SERVER['HTTP_X_PORTAL'] ?? null);
        $auth = AuthMiddleware::authenticate($config, is_string($portal) ? $portal : null);
        if (!$auth) {
            Response::error('Aktiv sessiya tapılmadı.', 401);
        }

        Response::success([
            'authenticated' => true,
            'actorType' => $auth['actorType'],
            'csrfToken' => $auth['csrfToken'],
            'user' => [
                'uid' => $auth['id'],
                'id' => $auth['id'],
                'email' => $auth['email'],
                'role' => $auth['role'],
                'roleName' => $auth['roleName'],
                'accessRole' => $auth['actorType'] === 'user' ? 'librarian' : 'reader',
                'category' => $auth['category'],
                'categoryRole' => $auth['category'] === 'Müəllim' ? 'teacher' : 'student',
                'firstName' => $auth['firstName'],
                'lastName' => $auth['lastName'],
                'phone' => $auth['phone'],
                'department' => $auth['department'],
                'ticketNumber' => $auth['ticketNumber'] ?? '',
                'maxBookLimit' => $auth['maxBookLimit'] ?? null,
                'status' => $auth['status'],
                'permissions' => $auth['permissions'] ?? [],
            ],
        ], 'Sessiya aktivdir.');
    }

    public static function setupAdmin(array $config): void
    {
        $body = Validator::jsonBody();
        $serverSecret = (string)($config['admin_setup_secret'] ?? '');
        $providedSecret = (string)($body['secretKey'] ?? '');

        if ($serverSecret === '' || !hash_equals($serverSecret, $providedSecret)) {
            Response::error('İcazə verilmədi: Administrator açarı yanlışdır və ya aktiv deyil.', 403);
        }

        $email = trim((string)($body['email'] ?? ''));
        $password = (string)($body['password'] ?? '');
        $firstName = trim((string)($body['firstName'] ?? 'Admin'));
        $lastName = trim((string)($body['lastName'] ?? 'Kitabxanaçı'));
        $phone = trim((string)($body['phone'] ?? ''));
        $role = in_array($body['role'] ?? 'admin', ['admin', 'librarian', 'readonly'], true)
            ? (string)$body['role']
            : 'admin';

        if (!Validator::validateEmail($email) || strlen($password) < 8) {
            Response::error('Düzgün e-poçt və minimum 8 simvollu şifrə tələb olunur.', 422);
        }

        $user = AuthService::createOrUpdateStaffUser($email, $password, $firstName, $lastName, $role, $phone);
        Response::success(['user' => $user], 'Administrator hesabı uğurla yaradıldı.', 201);
    }
}
