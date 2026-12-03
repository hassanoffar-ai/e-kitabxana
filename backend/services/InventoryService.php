<?php
declare(strict_types=1);

namespace App\Services;

use App\Config\Database;
use App\Helpers\Security;
use App\Models\AuditModel;
use App\Models\BookModel;
use App\Models\CopyModel;
use RuntimeException;

class InventoryService
{
    public static function getOverview(array $filters = []): array
    {
        $copies = CopyModel::findAll($filters);
        $total = count($copies);
        $verified = 0;
        $missing = 0;
        $damaged = 0;

        foreach ($copies as $c) {
            if (($c['auditStatus'] ?? '') === 'Yoxlanılıb') {
                $verified++;
            }
            if ($c['status'] === 'İtmiş') {
                $missing++;
            }
            if (in_array($c['condition'], ['Təmirə ehtiyac var', 'Yararsız'], true)) {
                $damaged++;
            }
        }

        return [
            'copies' => $copies,
            'stats' => [
                'total' => $total,
                'verified' => $verified,
                'pending' => $total - $verified,
                'missing' => $missing,
                'damaged' => $damaged,
            ],
        ];
    }

    public static function verifyCopy(string $copyId, array $options, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('SELECT * FROM book_copies WHERE id = ? FOR UPDATE');
            $stmt->execute([$copyId]);
            $copy = $stmt->fetch();
            if (!$copy) {
                throw new RuntimeException('Nüsxə tapılmadı.', 404);
            }

            $newCondition = $options['condition'] ?? $copy['condition'];
            $newShelf = isset($options['shelfLocation']) && trim((string)$options['shelfLocation']) !== ''
                ? Security::sanitizeString((string)$options['shelfLocation'])
                : $copy['shelf_location'];
            $newStatus = $options['status'] ?? $copy['status'];
            $notes = Security::sanitizeString($options['notes'] ?? '');

            $today = Security::bakuToday();
            $now = Security::utcNow();

            $pdo->prepare(
                "UPDATE book_copies
                 SET `condition` = ?, shelf_location = ?, status = ?,
                     last_audit_date = ?, audit_status = 'Yoxlanılıb', updated_at = ?
                 WHERE id = ?"
            )->execute([
                $newCondition,
                $newShelf,
                $newStatus,
                $today,
                $now,
                $copyId,
            ]);

            BookModel::recalculateCounts($copy['book_id']);

            // Ensure today's audit batch exists
            $auditId = 'audit-' . $today;
            $auditStmt = $pdo->prepare('SELECT id FROM inventory_audits WHERE id = ? LIMIT 1');
            $auditStmt->execute([$auditId]);
            if (!$auditStmt->fetch()) {
                $pdo->prepare(
                    "INSERT INTO inventory_audits
                     (id, audit_name, shelf_scope, started_by, total_checked, verified_count, missing_count, damaged_count, status, started_at, completed_at)
                     VALUES (?, ?, 'Ümumi Rəf Yoxlanışı', ?, 0, 0, 0, 0, 'Davam edir', ?, ?)"
                )->execute([$auditId, "Dövri İnventarlaşdırma ({$today})", $actor['id'] ?? null, $now, $now]);
            }

            $itemId = Security::generateId('auditem');
            $pdo->prepare(
                "INSERT INTO inventory_audit_items
                 (id, audit_id, copy_id, inventory_number, previous_status, new_status,
                  previous_condition, new_condition, shelf_location, verified_by, verified_at, notes)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
            )->execute([
                $itemId,
                $auditId,
                $copyId,
                $copy['inventory_number'],
                $copy['status'],
                $newStatus,
                $copy['condition'],
                $newCondition,
                $newShelf,
                $actor['id'] ?? null,
                $now,
                $notes !== '' ? $notes : null,
            ]);

            // Update audit summary counters
            $isMissing = $newStatus === 'İtmiş' ? 1 : 0;
            $isDamaged = in_array($newCondition, ['Təmirə ehtiyac var', 'Yararsız'], true) ? 1 : 0;
            $pdo->prepare(
                "UPDATE inventory_audits
                 SET total_checked = total_checked + 1,
                     verified_count = verified_count + 1,
                     missing_count = missing_count + ?,
                     damaged_count = damaged_count + ?,
                     completed_at = ?
                 WHERE id = ?"
            )->execute([$isMissing, $isDamaged, $now, $auditId]);

            ActivityService::log(
                $actor,
                'inventory.verify',
                'copy',
                $copyId,
                "{$copy['inventory_number']} ({$newStatus}, {$newCondition})",
                ['shelfLocation' => $newShelf],
                'İnventar yoxlanışı'
            );

            $pdo->commit();
            return CopyModel::findById($copyId);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function getHistory(int $limit = 50): array
    {
        return AuditModel::getHistory($limit);
    }
}
