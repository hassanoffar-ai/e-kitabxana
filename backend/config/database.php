<?php
declare(strict_types=1);

namespace App\Config;

use App\Helpers\Env;
use PDO;
use PDOException;
use RuntimeException;

class Database
{
    private static ?PDO $instance = null;

    public static function getConnection(): PDO
    {
        if (self::$instance !== null) {
            return self::$instance;
        }

        $host = Env::get('DB_HOST', '127.0.0.1') ?: '127.0.0.1';
        $port = Env::get('DB_PORT', '3306') ?: '3306';
        $dbName = Env::get('DB_DATABASE', 'libra_ai') ?: 'libra_ai';
        $username = Env::get('DB_USERNAME', 'root') ?: 'root';
        $password = Env::get('DB_PASSWORD', '') ?? '';
        $dbTimezone = Env::get('DB_TIMEZONE', '+00:00') ?: '+00:00';

        $dsn = sprintf(
            'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
            $host,
            $port,
            $dbName
        );

        try {
            $pdo = new PDO($dsn, $username, $password, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_STRINGIFY_FETCHES => false,
            ]);

            $pdo->exec("SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci");
            $stmt = $pdo->prepare("SET time_zone = ?");
            $stmt->execute([$dbTimezone]);

            self::$instance = $pdo;
            return self::$instance;
        } catch (PDOException $e) {
            throw new RuntimeException('Verilənlər bazası ilə bağlantı qurulmadı.', 503, $e);
        }
    }

    public static function reset(): void
    {
        self::$instance = null;
    }

    public static function ping(): bool
    {
        try {
            $pdo = self::getConnection();
            $pdo->query('SELECT 1');
            return true;
        } catch (\Throwable) {
            return false;
        }
    }
}
