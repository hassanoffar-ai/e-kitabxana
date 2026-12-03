<?php
declare(strict_types=1);

namespace App\Helpers;

class Logger
{
    private static function logPath(string $channel = 'app'): string
    {
        $dir = dirname(__DIR__) . '/storage/logs';
        if (!is_dir($dir)) {
            @mkdir($dir, 0750, true);
        }
        $safeChannel = preg_replace('/[^a-z0-9_-]/i', '', $channel) ?: 'app';
        return $dir . '/' . $safeChannel . '-' . gmdate('Y-m-d') . '.log';
    }

    public static function error(string $message, array $context = []): void
    {
        self::write('ERROR', $message, $context, 'error');
    }

    public static function info(string $message, array $context = []): void
    {
        self::write('INFO', $message, $context, 'app');
    }

    public static function security(string $message, array $context = []): void
    {
        self::write('SECURITY', $message, $context, 'security');
    }

    private static function write(string $level, string $message, array $context, string $channel): void
    {
        $timestamp = gmdate('Y-m-d\TH:i:s\Z');
        // Never log raw passwords, tokens, or secrets
        foreach (['password', 'password_hash', 'token', 'secret', 'authorization'] as $sensitive) {
            if (isset($context[$sensitive])) {
                $context[$sensitive] = '[REDACTED]';
            }
        }
        $ctxStr = $context ? ' ' . json_encode($context, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : '';
        $line = "[{$timestamp}] [{$level}] {$message}{$ctxStr}" . PHP_EOL;
        @file_put_contents(self::logPath($channel), $line, FILE_APPEND | LOCK_EX);
    }
}
