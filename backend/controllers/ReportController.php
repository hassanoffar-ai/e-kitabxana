<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\Response;
use App\Middleware\AuthMiddleware;
use App\Services\ReportService;

class ReportController
{
    public static function index(array $config): void
    {
        AuthMiddleware::requirePermission('reports.view', $config);
        $report = ReportService::generate([
            'startDate' => $_GET['startDate'] ?? null,
            'endDate' => $_GET['endDate'] ?? null,
        ]);
        Response::success($report, 'Hesabat məlumatları uğurla hazırlandı.');
    }

    public static function export(array $config): void
    {
        AuthMiddleware::requirePermission('reports.view', $config);
        $csv = ReportService::exportCsv([
            'startDate' => $_GET['startDate'] ?? null,
            'endDate' => $_GET['endDate'] ?? null,
        ]);

        $filename = 'Kitabxana_Hesabati_' . gmdate('Y-m-d') . '.csv';
        if (!headers_sent()) {
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="' . $filename . '"');
            header('X-Content-Type-Options: nosniff');
        }
        echo $csv;
        exit;
    }
}
