<?php
declare(strict_types=1);

namespace App\Models;

class CopyModel extends BaseModel
{
    public static function mapRow(array $row): array
    {
        return [
            'id' => $row['id'],
            'bookId' => $row['book_id'],
            'bookTitle' => $row['book_title'],
            'bookAuthor' => $row['book_author'],
            'inventoryNumber' => $row['inventory_number'],
            'barcode' => $row['barcode'] ?? '',
            'shelfLocation' => $row['shelf_location'],
            'condition' => $row['condition'],
            'status' => $row['status'],
            'addedDate' => $row['added_date'],
            'lastAuditDate' => $row['last_audit_date'] ?? null,
            'auditStatus' => $row['audit_status'] ?? 'Gözləyir',
            'notes' => $row['notes'] ?? '',
        ];
    }

    public static function findAll(array $filters = []): array
    {
        $where = [];
        $params = [];

        if (!empty($filters['bookId'])) {
            $where[] = 'book_id = ?';
            $params[] = (string)$filters['bookId'];
        }

        if (!empty($filters['q'])) {
            $q = '%' . trim((string)$filters['q']) . '%';
            $where[] = '(inventory_number LIKE ? OR barcode LIKE ? OR book_title LIKE ? OR book_author LIKE ? OR shelf_location LIKE ?)';
            array_push($params, $q, $q, $q, $q, $q);
        }

        if (!empty($filters['shelf']) && $filters['shelf'] !== 'all') {
            $where[] = 'shelf_location = ?';
            $params[] = (string)$filters['shelf'];
        }

        if (!empty($filters['status']) && $filters['status'] !== 'all') {
            $where[] = 'status = ?';
            $params[] = (string)$filters['status'];
        }

        if (!empty($filters['condition']) && $filters['condition'] !== 'all') {
            $where[] = '`condition` = ?';
            $params[] = (string)$filters['condition'];
        }

        if (!empty($filters['auditStatus']) && $filters['auditStatus'] !== 'all') {
            $where[] = 'audit_status = ?';
            $params[] = (string)$filters['auditStatus'];
        }

        $sql = 'SELECT * FROM book_copies';
        if ($where) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY created_at DESC, inventory_number ASC';

        $stmt = self::db()->prepare($sql);
        $stmt->execute($params);
        return array_map([self::class, 'mapRow'], $stmt->fetchAll());
    }

    public static function findById(string $id): ?array
    {
        $stmt = self::db()->prepare('SELECT * FROM book_copies WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row ? self::mapRow($row) : null;
    }

    public static function findByInventoryOrBarcode(string $query): ?array
    {
        $clean = strtoupper(trim($query));
        $stmt = self::db()->prepare(
            'SELECT * FROM book_copies WHERE UPPER(inventory_number) = ? OR UPPER(barcode) = ? LIMIT 1'
        );
        $stmt->execute([$clean, $clean]);
        $row = $stmt->fetch();
        if ($row) {
            return self::mapRow($row);
        }

        $like = '%' . $clean . '%';
        $stmt2 = self::db()->prepare(
            'SELECT * FROM book_copies WHERE UPPER(inventory_number) LIKE ? OR UPPER(barcode) LIKE ? LIMIT 1'
        );
        $stmt2->execute([$like, $like]);
        $row2 = $stmt2->fetch();
        return $row2 ? self::mapRow($row2) : null;
    }

    public static function countAll(): int
    {
        $stmt = self::db()->query('SELECT COUNT(*) AS cnt FROM book_copies');
        $row = $stmt->fetch();
        return (int)($row['cnt'] ?? 0);
    }
}
