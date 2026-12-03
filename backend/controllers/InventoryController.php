<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\Response;
use App\Helpers\Validator;
use App\Middleware\AuthMiddleware;
use App\Models\CopyModel;
use App\Services\InventoryService;

class InventoryController
{
    public static function index(array $config): void
    {
        AuthMiddleware::requirePermission('inventory.view', $config);
        $data = InventoryService::getOverview([
            'q' => $_GET['q'] ?? null,
            'shelf' => $_GET['shelf'] ?? null,
            'auditStatus' => $_GET['auditStatus'] ?? null,
        ]);
        Response::success($data, 'İnventar məlumatları yükləndi.');
    }

    public static function verify(array $config): void
    {
        $actor = AuthMiddleware::requirePermission('inventory.manage', $config);
        $body = Validator::jsonBody();

        $copyId = trim((string)($body['copyId'] ?? $body['id'] ?? ''));
        if ($copyId === '' && !empty($body['query'])) {
            $found = CopyModel::findByInventoryOrBarcode((string)$body['query']);
            if (!$found) {
                Response::error('Daxil edilən inventar nömrəsi və ya barkod üzrə nüsxə tapılmadı.', 404);
            }
            $copyId = $found['id'];
        }

        if ($copyId === '') {
            Response::error('Yoxlanılacaq nüsxə ID-si və ya inventar nömrəsi tələb olunur.', 422);
        }

        if (!empty($body['condition']) && !Validator::validateEnum((string)$body['condition'], ['Əla', 'Yaxşı', 'Təmirə ehtiyac var', 'Yararsız'])) {
            Response::error('Etibarsız fiziki vəziyyət seçildi.', 422);
        }
        if (!empty($body['status']) && !Validator::validateEnum((string)$body['status'], ['Fondda', 'Oxucuda', 'Silinib', 'İtmiş'])) {
            Response::error('Etibarsız nüsxə statusu seçildi.', 422);
        }

        $updated = InventoryService::verifyCopy($copyId, $body, $actor);
        Response::success($updated, 'İnventar yoxlanışı təsdiqləndi.');
    }

    public static function history(array $config): void
    {
        AuthMiddleware::requirePermission('inventory.view', $config);
        $limit = (int)($_GET['limit'] ?? 50);
        $history = InventoryService::getHistory($limit);
        Response::success($history, 'İnventar audit tarixçəsi yükləndi.');
    }
}
