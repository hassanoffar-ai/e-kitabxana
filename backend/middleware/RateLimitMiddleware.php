<?php
declare(strict_types=1);

namespace App\Middleware;

use App\Config\Database;
use App\Helpers\Logger;
use App\Helpers\Response;
use App\Helpers\Security;

class RateLimitMiddleware
{
    public static function checkLoginLimit(string $identifier, int $maxAttempts = 10, int $windowSeconds = 900): void
    {
        $pdo = Database::getConnection();
        $ip = Security::getClientIp();
        $cutoff = gmdate('Y-m-d H:i:s', time() - $windowSeconds);

        $stmt = $pdo->prepare(
            "SELECT COUNT(*) AS cnt
             FROM login_attempts
             WHERE success = 0
               AND attempted_at >= ?
               AND (ip_address = ? OR identifier = ?)"
        );
        $stmt->execute([$cutoff, $ip, strtolower(trim($identifier))]);
        $row = $stmt->fetch();

        if ($row && (int)$row['cnt'] >= $maxAttempts) {
            Logger::security('Login rate limit exceeded', [
                'ip' => $ip,
                'identifier' => $identifier,
            ]);
            Response::error(
                'Çox sayda uğursuz giriş cəhdi. Zəhmət olmasa bir neçə dəqiqə sonra yenidən cəhd edin.',
                429
            );
        }
    }

    public static function recordAttempt(string $identifier, bool $success): void
    {
        try {
            $pdo = Database::getConnection();
            $ip = Security::getClientIp();
            $stmt = $pdo->prepare(
                "INSERT INTO login_attempts (identifier, ip_address, success, attempted_at)
                 VALUES (?, ?, ?, ?)"
            );
            $stmt->execute([strtolower(trim($identifier)), $ip, $success ? 1 : 0, Security::utcNow()]);

            // Periodically prune attempts older than 24h
            if (random_int(1, 20) === 1) {
                $oldCutoff = gmdate('Y-m-d H:i:s', time() - 86400);
                $del = $pdo->prepare("DELETE FROM login_attempts WHERE attempted_at < ?");
                $del->execute([$oldCutoff]);
            }
        } catch (\Throwable $e) {
            Logger::error('Failed to record login attempt', ['error' => $e->getMessage()]);
        }
    }
}
