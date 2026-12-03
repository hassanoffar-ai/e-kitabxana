<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\Response;
use App\Middleware\AuthMiddleware;
use App\Services\DashboardService;

class DashboardController
{
    public static function index(array $config): void
    {
        AuthMiddleware::requirePermission('dashboard.view', $config);
        $data = DashboardService::getDashboardData();
        Response::success($data, 'İdarəetmə paneli statistikaları uğurla yükləndi.');
    }
}
