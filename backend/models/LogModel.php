<?php
declare(strict_types=1);

namespace App\Models;

use App\Helpers\Security;

class LogModel extends BaseModel
{
    public static function getActivityLogs(int $limit = 100): array
    {
        $limit = max(1, min(500, $limit));
        $stmt = self::db()->query(
            "SELECT * FROM activity_logs ORDER BY created_at DESC, id DESC LIMIT {$limit}"
        );
        return array_map(function (array $row): array {
            return [
                'id' => (int)$row['id'],
                'actorType' => $row['actor_type'],
                'actorId' => $row['actor_id'],
                'actorName' => $row['actor_name'],
                'actionType' => $row['action_type'],
                'entityType' => $row['entity_type'],
                'entityId' => $row['entity_id'],
                'entityTitle' => $row['entity_title'],
                'details' => $row['details'] ? json_decode($row['details'], true) : null,
                'ipAddress' => $row['ip_address'],
                'createdAt' => Security::toIsoUtc($row['created_at']),
                'displayTime' => Security::formatBakuDateTime($row['created_at']),
            ];
        }, $stmt->fetchAll());
    }

    public static function getSyncLogs(int $limit = 50): array
    {
        $limit = max(1, min(200, $limit));
        $stmt = self::db()->query(
            "SELECT * FROM sync_logs ORDER BY created_at DESC LIMIT {$limit}"
        );
        return array_map(function (array $row): array {
            return [
                'id' => $row['id'],
                'actionType' => $row['action_type'],
                'entityTitle' => $row['entity_title'],
                'timestamp' => Security::formatBakuDateTime($row['synced_at'] ?? $row['created_at']),
                'status' => $row['status'],
                'idempotencyKey' => $row['idempotency_key'] ?? null,
            ];
        }, $stmt->fetchAll());
    }
}
