<?php
declare(strict_types=1);

namespace App\Middleware;

class CorsMiddleware
{
    public static function handle(array $config): void
    {
        header('X-Content-Type-Options: nosniff');
        header('X-Frame-Options: SAMEORIGIN');
        header('Referrer-Policy: strict-origin-when-cross-origin');
        header('X-XSS-Protection: 1; mode=block');

        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        $allowedOrigins = $config['cors_allowed_origins'] ?? [];
        $isDev = ($config['env'] ?? 'production') === 'development';

        if ($origin !== '') {
            $isAllowed = in_array($origin, $allowedOrigins, true);
            if (!$isAllowed && $isDev) {
                $host = parse_url($origin, PHP_URL_HOST);
                if (in_array($host, ['localhost', '127.0.0.1'], true)) {
                    $isAllowed = true;
                }
            }

            if ($isAllowed) {
                header("Access-Control-Allow-Origin: {$origin}");
                header('Vary: Origin');
                header('Access-Control-Allow-Credentials: true');
                header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
                header('Access-Control-Allow-Headers: Content-Type, Authorization, X-CSRF-Token, X-Portal, X-Idempotency-Key');
                header('Access-Control-Max-Age: 86400');
            }
        }

        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
            http_response_code(204);
            exit;
        }
    }
}
