<?php
declare(strict_types=1);

use App\Helpers\Env;

$backendRoot = dirname(__DIR__);
require_once $backendRoot . '/helpers/Env.php';

Env::load($backendRoot . '/.env');

$timezone = Env::get('APP_TIMEZONE', 'Asia/Baku') ?: 'Asia/Baku';
date_default_timezone_set('UTC');

return [
    'app_name' => Env::get('APP_NAME', 'LIBRA AI - Peşə Kitabxanası'),
    'env' => Env::get('APP_ENV', 'production'),
    'debug' => Env::bool('APP_DEBUG', false),
    'app_url' => rtrim((string)Env::get('APP_URL', 'http://localhost/libra-ai/backend/public'), '/'),
    'frontend_url' => rtrim((string)Env::get('FRONTEND_URL', 'http://localhost:3000'), '/'),
    'cors_allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string)Env::get('CORS_ALLOWED_ORIGINS', Env::get('FRONTEND_URL', 'http://localhost:3000')))
    ))),
    'display_timezone' => $timezone,
    'session_lifetime' => Env::int('SESSION_LIFETIME_SECONDS', 432000),
    'token_lifetime' => Env::int('TOKEN_LIFETIME_SECONDS', 432000),
    'csrf_enabled' => Env::bool('CSRF_ENABLED', true),
    'rate_limit_login_max' => Env::int('RATE_LIMIT_LOGIN_MAX', 10),
    'rate_limit_login_window' => Env::int('RATE_LIMIT_LOGIN_WINDOW', 900),
    'max_upload_size' => Env::int('MAX_UPLOAD_SIZE_BYTES', 52428800),
    'allowed_upload_extensions' => array_values(array_filter(array_map(
        'strtolower',
        array_map('trim', explode(',', (string)Env::get('ALLOWED_UPLOAD_EXTENSIONS', 'pdf,epub,doc,docx,ppt,pptx,xls,xlsx')))
    ))),
    'admin_setup_secret' => Env::get('ADMIN_SETUP_SECRET', ''),
    'paths' => [
        'root' => $backendRoot,
        'storage' => $backendRoot . '/storage',
        'uploads' => $backendRoot . '/storage/uploads',
        'documents' => $backendRoot . '/storage/documents',
        'logs' => $backendRoot . '/storage/logs',
    ],
];
