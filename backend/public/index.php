<?php
declare(strict_types=1);

$backendRoot = dirname(__DIR__);
$config = require $backendRoot . '/config/app.php';

// Autoload App\* classes from backend subdirectories
spl_autoload_register(function (string $class) use ($backendRoot): void {
    $prefix = 'App\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $relative = substr($class, strlen($prefix));
    $parts = explode('\\', $relative);
    if (count($parts) < 2) {
        return;
    }

    $folder = strtolower($parts[0]);
    $file = implode('/', array_slice($parts, 1)) . '.php';
    $path = $backendRoot . '/' . $folder . '/' . $file;

    if (is_file($path)) {
        require_once $path;
    }
});

// Explicit classmap for Database (uppercase filename vs lowercase config folder)
require_once $backendRoot . '/config/database.php';

use App\Helpers\Logger;
use App\Helpers\Response;
use App\Middleware\CorsMiddleware;

if (($config['debug'] ?? false) === false) {
    ini_set('display_errors', '0');
    error_reporting(E_ALL);
}

set_exception_handler(function (\Throwable $e) use ($config): void {
    $code = (int)$e->getCode();
    if ($code >= 400 && $code < 500) {
        Response::error($e->getMessage(), $code);
    }

    Logger::error('Unhandled API exception', [
        'message' => $e->getMessage(),
        'code' => $code,
        'file' => basename($e->getFile()),
        'line' => $e->getLine(),
    ]);

    if ($code === 503) {
        Response::error('Verilənlər bazası ilə bağlantı qurulmadı. Zəhmət olmasa server parametrlərini yoxlayın.', 503);
    }

    $msg = ($config['debug'] ?? false)
        ? $e->getMessage()
        : 'Serverdə daxili xəta baş verdi. Zəhmət olmasa daha sonra yenidən cəhd edin.';
    Response::error($msg, 500);
});

CorsMiddleware::handle($config);

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$rawPath = (string)(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?? '/');

// Support Apache subfolder hosting (/libra-ai/backend/public/api/v1/...) and root (/api/v1/...)
$apiPrefixPos = strpos($rawPath, '/api/v1');
if ($apiPrefixPos !== false) {
    $routePath = substr($rawPath, $apiPrefixPos);
} else {
    $scriptDir = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/');
    if ($scriptDir !== '' && $scriptDir !== '/' && str_starts_with($rawPath, $scriptDir)) {
        $routePath = substr($rawPath, strlen($scriptDir));
    } else {
        $routePath = $rawPath;
    }
}
$routePath = '/' . ltrim($routePath, '/');
$routePath = rtrim($routePath, '/') ?: '/';

$dispatch = require $backendRoot . '/routes/api.php';
$dispatch($method, $routePath, $config);
