<?php
declare(strict_types=1);

namespace App\Models;

use App\Helpers\Security;

class AuditModel extends BaseModel
{
    public static function getHistory(int $limit = 50): array
    {
        $limit = max(1, min(200, $limit));
        $stmt = self::db()->query(
            "SELECT i.*, c.book_title, c.book_author
             FROM inventory_audit_items i
             LEFT JOIN book_copies c ON c.id = i.copy_id
             ORDER BY i.verified_at DESC
             LIMIT {$limit}"
        );

        return array_map(function (array $row): array {
            return [
                'id' => $row['id'],
                'auditId' => $row['audit_id'],
                'copyId' => $row['copy_id'],
                'inventoryNumber' => $row['inventory_number'],
                'bookTitle' => $row['book_title'] ?? '',
                'bookAuthor' => $row['book_author'] ?? '',
                'previousStatus' => $row['previous_status'],
                'newStatus' => $row['new_status'],
                'previousCondition' => $row['previous_condition'],
                'newCondition' => $row['new_condition'],
                'shelfLocation' => $row['shelf_location'],
                'verifiedBy' => $row['verified_by'],
                'verifiedAt' => Security::toIsoUtc($row['verified_at']),
                'verifiedAtDisplay' => Security::formatBakuDateTime($row['verified_at']),
                'notes' => $row['notes'] ?? '',
            ];
        }, $stmt->fetchAll());
    }
}
