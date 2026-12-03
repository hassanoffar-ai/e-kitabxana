<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Config\Database;
use App\Helpers\Response;
use App\Helpers\Security;
use App\Helpers\Validator;
use App\Middleware\AuthMiddleware;
use App\Models\BookModel;
use App\Models\CopyModel;
use App\Models\DigitalResourceModel;
use App\Models\LoanModel;
use App\Models\LogModel;
use App\Models\ReaderModel;
use App\Models\ReservationModel;
use App\Services\ActivityService;
use App\Services\AssistantService;
use App\Services\MigrationService;

class SystemController
{
    public static function health(): void
    {
        $dbConnected = Database::ping();
        $status = $dbConnected ? 200 : 503;

        Response::json([
            'success' => $dbConnected,
            'message' => $dbConnected ? 'PHP API və MySQL bağlantısı aktivdir.' : 'Verilənlər bazası əlçatan deyil.',
            'data' => [
                'status' => $dbConnected ? 'ok' : 'degraded',
                'database' => $dbConnected ? 'connected' : 'disconnected',
                'serverTimeUtc' => gmdate('Y-m-d\TH:i:s\Z'),
                'serverTimeBaku' => Security::formatBakuDateTime(Security::utcNow()),
            ],
        ], $status);
    }

    public static function syncStatus(array $config): void
    {
        AuthMiddleware::requireStaff($config);
        $dbConnected = Database::ping();
        $logs = LogModel::getSyncLogs(50);

        $pendingCount = 0;
        $lastSyncTime = Security::formatBakuDateTime(Security::utcNow());
        foreach ($logs as $log) {
            if ($log['status'] === 'Gözləyir') {
                $pendingCount++;
            }
        }
        if (!empty($logs[0]['timestamp'])) {
            $lastSyncTime = $logs[0]['timestamp'];
        }

        Response::success([
            'isOnline' => $dbConnected,
            'dbConnected' => $dbConnected,
            'lastSyncTime' => $lastSyncTime,
            'pendingCount' => $pendingCount,
            'logs' => $logs,
        ], 'Sinxronizasiya vəziyyəti əldə edildi.');
    }

    public static function sync(array $config): void
    {
        $actor = AuthMiddleware::requireStaff($config);
        $body = Validator::jsonBody();
        $dbConnected = Database::ping();
        if (!$dbConnected) {
            Response::error('MySQL serveri ilə bağlantı qurulmadığı üçün sinxronizasiya icra olunmadı.', 503);
        }

        $pdo = Database::getConnection();
        $now = Security::utcNow();
        $syncedCount = 0;

        $pendingRows = $pdo->query("SELECT id FROM sync_logs WHERE status = 'Gözləyir'")->fetchAll();
        if (!empty($pendingRows)) {
            $pdo->prepare("UPDATE sync_logs SET status = 'Uğurlu', synced_at = ? WHERE status = 'Gözləyir'")
                ->execute([$now]);
            $syncedCount = count($pendingRows);
        }

        // Optional queued operations acknowledgement with idempotency keys
        $operations = is_array($body['operations'] ?? null) ? $body['operations'] : [];
        foreach ($operations as $op) {
            $key = Security::sanitizeString((string)($op['idempotencyKey'] ?? ''));
            $actionType = Security::sanitizeString((string)($op['actionType'] ?? 'Sinxronizasiya'));
            $entityTitle = Security::sanitizeString((string)($op['entityTitle'] ?? 'Server yoxlaması'));
            ActivityService::log($actor, 'sync.ack', 'system', null, $entityTitle, [], $actionType, $key !== '' ? $key : null);
            $syncedCount++;
        }

        if ($syncedCount === 0) {
            ActivityService::log($actor, 'sync.check', 'system', null, 'Verilənlər bazası bağlantısı təsdiqləndi', [], 'Sinxronizasiya');
        }

        Response::success([
            'success' => true,
            'syncedCount' => $syncedCount,
            'lastSyncTime' => Security::formatBakuDateTime($now),
        ], 'Server sinxronizasiyası uğurla tamamlandı.');
    }

    public static function activityLogs(array $config): void
    {
        AuthMiddleware::requirePermission('logs.view', $config);
        $limit = (int)($_GET['limit'] ?? 100);
        Response::success(LogModel::getActivityLogs($limit), 'Fəaliyyət jurnalı yükləndi.');
    }

    public static function assistantAsk(array $config): void
    {
        AuthMiddleware::requireAuth($config);
        $body = Validator::jsonBody();
        $query = trim((string)($body['query'] ?? ''));
        if ($query === '') {
            Response::error('Sorğu mətni daxil edilməyib.', 422);
        }
        $result = AssistantService::ask($query);
        Response::success($result, 'Köməkçi cavabı hazırlandı.');
    }

    public static function migrationExport(array $config): void
    {
        AuthMiddleware::requireAdmin($config);
        $data = [
            'exportedAt' => gmdate('Y-m-d\TH:i:s\Z'),
            'books' => BookModel::findAll(['includeArchived' => true]),
            'copies' => CopyModel::findAll(),
            'readers' => ReaderModel::findAll(),
            'loans' => LoanModel::findAll(),
            'reservations' => ReservationModel::findAll(),
            'digitalResources' => DigitalResourceModel::findAll([], $config['app_url'] ?? ''),
            'syncLogs' => LogModel::getSyncLogs(200),
        ];
        Response::success($data, 'Mövcud MySQL verilənləri JSON formatında ixrac edildi.');
    }

    public static function migrationImport(array $config): void
    {
        $actor = AuthMiddleware::requireAdmin($config);
        $body = Validator::jsonBody();
        $report = MigrationService::importPayload($body, $actor);
        Response::success($report, 'Məlumat miqrasiyası uğurla tamamlandı.');
    }
}
