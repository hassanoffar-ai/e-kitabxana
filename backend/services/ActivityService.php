<?php
declare(strict_types=1);

namespace App\Services;

use App\Config\Database;
use App\Helpers\Security;

class ActivityService
{
    public static function log(
        ?array $actor,
        string $actionType,
        string $entityType,
        ?string $entityId,
        string $entityTitle,
        array $details = [],
        ?string $syncActionLabel = null,
        ?string $idempotencyKey = null
    ): void {
        $pdo = Database::getConnection();
        $actorType = $actor['actorType'] ?? 'system';
        $actorId = $actor['id'] ?? null;
        $actorName = $actor
            ? trim(($actor['firstName'] ?? '') . ' ' . ($actor['lastName'] ?? ''))
            : 'Sistem';
        $now = Security::utcNow();

        $stmt = $pdo->prepare(
            "INSERT INTO activity_logs
             (actor_type, actor_id, actor_name, action_type, entity_type, entity_id, entity_title, details, ip_address, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        );
        $stmt->execute([
            $actorType,
            $actorId,
            $actorName,
            $actionType,
            $entityType,
            $entityId,
            mb_substr($entityTitle, 0, 250),
            !empty($details) ? json_encode($details, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) : null,
            Security::getClientIp(),
            $now,
        ]);

        if ($syncActionLabel !== null) {
            $syncStmt = $pdo->prepare(
                "INSERT INTO sync_logs (id, action_type, entity_title, status, idempotency_key, synced_at, created_at)
                 VALUES (?, ?, ?, 'Uğurlu', ?, ?, ?)
                 ON DUPLICATE KEY UPDATE status = 'Uğurlu', synced_at = VALUES(synced_at)"
            );
            $syncStmt->execute([
                Security::generateId('sync'),
                $syncActionLabel,
                mb_substr($entityTitle, 0, 250),
                $idempotencyKey,
                $now,
                $now,
            ]);
        }
    }
}
