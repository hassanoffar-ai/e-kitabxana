<?php
declare(strict_types=1);

namespace App\Models;

class ReservationModel extends BaseModel
{
    public static function mapRow(array $row): array
    {
        return [
            'id' => $row['id'],
            'readerId' => $row['reader_id'],
            'readerName' => $row['reader_name'],
            'readerTicket' => $row['reader_ticket'],
            'bookId' => $row['book_id'],
            'bookTitle' => $row['book_title'],
            'bookAuthor' => $row['book_author'],
            'reservedDate' => $row['reserved_date'],
            'queuePosition' => (int)$row['queue_position'],
            'status' => $row['status'],
            'assignedCopyId' => $row['assigned_copy_id'] ?? null,
            'assignedInventoryNumber' => $row['assigned_inventory_number'] ?? null,
        ];
    }

    public static function findAll(array $filters = []): array
    {
        $where = [];
        $params = [];

        if (!empty($filters['readerId'])) {
            $where[] = 'reader_id = ?';
            $params[] = (string)$filters['readerId'];
        }

        if (!empty($filters['status']) && $filters['status'] !== 'all') {
            $where[] = 'status = ?';
            $params[] = (string)$filters['status'];
        }

        if (!empty($filters['q'])) {
            $q = '%' . trim((string)$filters['q']) . '%';
            $where[] = '(reader_name LIKE ? OR reader_ticket LIKE ? OR book_title LIKE ? OR book_author LIKE ?)';
            array_push($params, $q, $q, $q, $q);
        }

        $sql = 'SELECT * FROM reservations';
        if ($where) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY reserved_date DESC, queue_position ASC, created_at DESC';

        $stmt = self::db()->prepare($sql);
        $stmt->execute($params);
        return array_map([self::class, 'mapRow'], $stmt->fetchAll());
    }

    public static function findById(string $id): ?array
    {
        $stmt = self::db()->prepare('SELECT * FROM reservations WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row ? self::mapRow($row) : null;
    }
}
