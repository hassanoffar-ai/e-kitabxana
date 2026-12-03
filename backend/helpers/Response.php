<?php
declare(strict_types=1);

namespace App\Helpers;

class Response
{
    public static function json(array $payload, int $status = 200): never
    {
        if (!headers_sent()) {
            http_response_code($status);
            header('Content-Type: application/json; charset=utf-8');
            header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
            header('Pragma: no-cache');
        }
        echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function success(
        mixed $data = [],
        string $message = 'Əməliyyat uğurla tamamlandı',
        int $status = 200
    ): never {
        self::json([
            'success' => true,
            'message' => $message,
            'data' => $data,
        ], $status);
    }

    public static function error(
        string $message = 'Əməliyyat zamanı xəta baş verdi',
        int $status = 400,
        array $errors = []
    ): never {
        self::json([
            'success' => false,
            'message' => $message,
            'errors' => empty($errors) ? new \stdClass() : $errors,
        ], $status);
    }
}
