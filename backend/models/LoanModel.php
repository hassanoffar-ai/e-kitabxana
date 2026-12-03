<?php
declare(strict_types=1);

namespace App\Models;

use App\Helpers\Security;

class LoanModel extends BaseModel
{
    public static function mapRow(array $row, ?string $today = null): array
    {
        $today = $today ?? Security::bakuToday();
        $status = $row['status'];
        if ($status === 'Aktiv' && $row['due_date'] < $today) {
            $status = 'Gecikib';
        }

        return [
            'id' => $row['id'],
            'readerId' => $row['reader_id'],
            'readerName' => $row['reader_name'],
            'readerTicket' => $row['reader_ticket'],
            'readerRole' => $row['reader_role'] ?? 'student',
            'readerCategory' => $row['reader_category'] ?? 'Tələbə',
            'specialty' => $row['specialty'] ?? '',
            'courseYear' => $row['course_year'] ?? '',
            'position' => $row['position'] ?? '',
            'readerTypeSnapshot' => $row['reader_type_snapshot'] ?? '',
            'bookId' => $row['book_id'],
            'bookTitle' => $row['book_title'],
            'bookAuthor' => $row['book_author'],
            'copyId' => $row['copy_id'],
            'inventoryNumber' => $row['inventory_number'],
            'issueDate' => $row['issue_date'],
            'dueDate' => $row['due_date'],
            'returnDate' => $row['return_date'] ?? null,
            'status' => $status,
            'conditionAtIssue' => $row['condition_at_issue'],
            'conditionAtReturn' => $row['condition_at_return'] ?? null,
            'notes' => $row['notes'] ?? '',
        ];
    }

    public static function findAll(array $filters = []): array
    {
        $today = Security::bakuToday();
        $where = [];
        $params = [];

        if (!empty($filters['readerId'])) {
            $where[] = 'reader_id = ?';
            $params[] = (string)$filters['readerId'];
        }

        if (!empty($filters['status']) && $filters['status'] !== 'all') {
            $st = (string)$filters['status'];
            if ($st === 'Gecikib') {
                $where[] = "(status = 'Gecikib' OR (status = 'Aktiv' AND due_date < ?))";
                $params[] = $today;
            } elseif ($st === 'Aktiv') {
                $where[] = "(status = 'Aktiv' AND due_date >= ?)";
                $params[] = $today;
            } else {
                $where[] = 'status = ?';
                $params[] = $st;
            }
        }

        if (!empty($filters['q'])) {
            $q = '%' . trim((string)$filters['q']) . '%';
            $where[] = '(inventory_number LIKE ? OR reader_ticket LIKE ? OR reader_name LIKE ? OR book_title LIKE ?)';
            array_push($params, $q, $q, $q, $q);
        }

        $sql = 'SELECT * FROM loans';
        if ($where) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY issue_date DESC, created_at DESC';

        $stmt = self::db()->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        return array_map(fn(array $r) => self::mapRow($r, $today), $rows);
    }

    public static function findById(string $id): ?array
    {
        $stmt = self::db()->prepare('SELECT * FROM loans WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row ? self::mapRow($row) : null;
    }
}
