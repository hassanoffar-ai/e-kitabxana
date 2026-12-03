<?php
declare(strict_types=1);

/**
 * LIBRA AI - Təhlükəsiz Administrator / Əməkdaş Hesabı Yaratma Skripti (CLI)
 *
 * İstifadə qaydası:
 *   php backend/scripts/create-admin.php <email> [ad] [soyad] [rol: admin|librarian|readonly]
 *
 * Şifrə təhlükəsizlik məqsədilə interaktiv soruşulur və ya ADMIN_INITIAL_PASSWORD mühit dəyişənindən oxunur.
 */

if (PHP_SAPI !== 'cli') {
    fwrite(STDERR, "Bu skript yalnız CLI (terminal) rejimində icra edilə bilər.\n");
    exit(1);
}

$backendRoot = dirname(__DIR__);
require_once $backendRoot . '/config/app.php';
require_once $backendRoot . '/config/database.php';
require_once $backendRoot . '/helpers/Security.php';
require_once $backendRoot . '/helpers/Logger.php';
require_once $backendRoot . '/helpers/Validator.php';
require_once $backendRoot . '/middleware/RateLimitMiddleware.php';
require_once $backendRoot . '/models/BaseModel.php';
require_once $backendRoot . '/models/UserModel.php';
require_once $backendRoot . '/models/ReaderModel.php';
require_once $backendRoot . '/services/ActivityService.php';
require_once $backendRoot . '/services/AuthService.php';

use App\Helpers\Validator;
use App\Services\AuthService;

$email = $argv[1] ?? '';
if ($email === '') {
    fwrite(STDOUT, "Administrator E-poçtu: ");
    $email = trim((string)fgets(STDIN));
}

if (!Validator::validateEmail($email)) {
    fwrite(STDERR, "Xəta: Düzgün e-poçt ünvanı daxil edin.\n");
    exit(1);
}

$firstName = $argv[2] ?? '';
if ($firstName === '') {
    fwrite(STDOUT, "Ad [Admin]: ");
    $firstName = trim((string)fgets(STDIN)) ?: 'Admin';
}

$lastName = $argv[3] ?? '';
if ($lastName === '') {
    fwrite(STDOUT, "Soyad [Kitabxanaçı]: ");
    $lastName = trim((string)fgets(STDIN)) ?: 'Kitabxanaçı';
}

$role = $argv[4] ?? 'admin';
if (!in_array($role, ['admin', 'librarian', 'readonly'], true)) {
    fwrite(STDERR, "Xəta: Rol yalnız admin, librarian və ya readonly ola bilər.\n");
    exit(1);
}

$password = getenv('ADMIN_INITIAL_PASSWORD') ?: '';
if ($password === '') {
    fwrite(STDOUT, "Şifrə (minimum 8 simvol): ");
    $password = trim((string)fgets(STDIN));
}

if (strlen($password) < 8) {
    fwrite(STDERR, "Xəta: Şifrə minimum 8 simvoldan ibarət olmalıdır.\n");
    exit(1);
}

try {
    $user = AuthService::createOrUpdateStaffUser($email, $password, $firstName, $lastName, $role);
    fwrite(STDOUT, "\nUğurlu! Hesab yaradıldı / yeniləndi:\n");
    fwrite(STDOUT, "  ID:    {$user['id']}\n");
    fwrite(STDOUT, "  E-poçt:{$user['email']}\n");
    fwrite(STDOUT, "  Rol:   {$user['role']}\n");
    fwrite(STDOUT, "İndi /admin səhifəsindən daxil ola bilərsiniz.\n");
    exit(0);
} catch (\Throwable $e) {
    fwrite(STDERR, "Xəta baş verdi: " . $e->getMessage() . "\n");
    exit(1);
}
