<?php
declare(strict_types=1);

namespace App\Helpers;

class Security
{
    public static function generateId(string $prefix = 'id'): string
    {
        return sprintf('%s-%s-%s', $prefix, (string)(int)(microtime(true) * 1000), bin2hex(random_bytes(3)));
    }

    public static function generateToken(int $bytes = 32): string
    {
        return bin2hex(random_bytes($bytes));
    }

    public static function hashToken(string $rawToken): string
    {
        return hash('sha256', $rawToken);
    }

    public static function sanitizeString(?string $value): string
    {
        if ($value === null) {
            return '';
        }
        $trimmed = trim($value);
        // Strip null bytes and ASCII control characters except newline/tab
        return preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $trimmed) ?? '';
    }

    public static function escapeHtml(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    public static function getClientIp(): string
    {
        $remote = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
        return substr((string)$remote, 0, 45);
    }

    public static function getUserAgent(): string
    {
        return substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 250);
    }

    public static function bakuToday(): string
    {
        $dt = new \DateTimeImmutable('now', new \DateTimeZone('Asia/Baku'));
        return $dt->format('Y-m-d');
    }

    public static function utcNow(): string
    {
        return gmdate('Y-m-d H:i:s');
    }

    public static function toIsoUtc(?string $mysqlDatetime): string
    {
        if (!$mysqlDatetime) {
            return gmdate('Y-m-d\TH:i:s\Z');
        }
        try {
            $dt = new \DateTimeImmutable($mysqlDatetime, new \DateTimeZone('UTC'));
            return $dt->format('Y-m-d\TH:i:s\Z');
        } catch (\Throwable) {
            return $mysqlDatetime;
        }
    }

    public static function formatBakuDateTime(?string $mysqlDatetime): string
    {
        if (!$mysqlDatetime) {
            return '';
        }
        try {
            $dt = new \DateTimeImmutable($mysqlDatetime, new \DateTimeZone('UTC'));
            return $dt->setTimezone(new \DateTimeZone('Asia/Baku'))->format('d.m.Y H:i');
        } catch (\Throwable) {
            return $mysqlDatetime;
        }
    }

    public static function isHttps(): bool
    {
        if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
            return true;
        }
        if (($_SERVER['SERVER_PORT'] ?? null) == 443) {
            return true;
        }
        if (strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https') {
            return true;
        }
        return false;
    }

    public static function setAuthCookie(string $name, string $value, int $ttlSeconds, bool $httpOnly = true): void
    {
        setcookie($name, $value, [
            'expires' => $ttlSeconds > 0 ? time() + $ttlSeconds : time() - 3600,
            'path' => '/',
            'secure' => self::isHttps(),
            'httponly' => $httpOnly,
            'samesite' => 'Lax',
        ]);
    }
}
