<?php
declare(strict_types=1);

namespace App\Models;

class ReaderModel extends BaseModel
{
    public static function mapRow(array $row): array
    {
        return [
            'id' => $row['id'],
            'ticketNumber' => $row['ticket_number'],
            'firstName' => $row['first_name'],
            'lastName' => $row['last_name'],
            'fatherName' => $row['father_name'] ?? '',
            'category' => $row['category'],
            'role' => $row['role'],
            'accessRole' => $row['access_role'],
            'department' => $row['department'],
            'specialty' => $row['specialty'] ?? '',
            'courseYear' => $row['course_year'] ?? '',
            'position' => $row['position'] ?? '',
            'phone' => $row['phone'],
            'email' => $row['email'] ?? '',
            'maxBookLimit' => (int)$row['max_book_limit'],
            'status' => $row['status'],
            'registeredDate' => $row['registered_date'],
            'notes' => $row['notes'] ?? '',
        ];
    }

    public static function findAll(array $filters = []): array
    {
        $where = [];
        $params = [];

        if (!empty($filters['q'])) {
            $q = '%' . trim((string)$filters['q']) . '%';
            $where[] = "(CONCAT(first_name, ' ', last_name, ' ', COALESCE(father_name, '')) LIKE ? OR ticket_number LIKE ? OR department LIKE ? OR phone LIKE ? OR email LIKE ?)";
            array_push($params, $q, $q, $q, $q, $q);
        }

        if (!empty($filters['category']) && $filters['category'] !== 'all') {
            $where[] = 'category = ?';
            $params[] = (string)$filters['category'];
        }

        if (!empty($filters['status']) && $filters['status'] !== 'all') {
            $st = (string)$filters['status'];
            if ($st === 'active' || $st === 'Aktiv') {
                $where[] = "status IN ('active', 'Aktiv')";
            } elseif ($st === 'blocked' || $st === 'Bloklanıb') {
                $where[] = "status IN ('blocked', 'Bloklanıb')";
            } elseif ($st === 'pending') {
                $where[] = "status IN ('pending', 'Təsdiq gözləyir')";
            } else {
                $where[] = 'status = ?';
                $params[] = $st;
            }
        }

        $sql = 'SELECT * FROM readers';
        if ($where) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY created_at DESC';

        $stmt = self::db()->prepare($sql);
        $stmt->execute($params);
        return array_map([self::class, 'mapRow'], $stmt->fetchAll());
    }

    public static function findById(string $id): ?array
    {
        $stmt = self::db()->prepare('SELECT * FROM readers WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row ? self::mapRow($row) : null;
    }

    public static function findByEmail(string $email): ?array
    {
        $stmt = self::db()->prepare('SELECT * FROM readers WHERE LOWER(email) = ? LIMIT 1');
        $stmt->execute([strtolower(trim($email))]);
        $row = $stmt->fetch();
        return $row ? self::mapRow($row) : null;
    }

    public static function findByTicket(string $ticket): ?array
    {
        $stmt = self::db()->prepare('SELECT * FROM readers WHERE UPPER(ticket_number) = ? LIMIT 1');
        $stmt->execute([strtoupper(trim($ticket))]);
        $row = $stmt->fetch();
        return $row ? self::mapRow($row) : null;
    }

    public static function generateNextTicketNumber(): string
    {
        $stmt = self::db()->query("SELECT ticket_number FROM readers WHERE ticket_number LIKE 'OX-%'");
        $highest = 1000;
        foreach ($stmt->fetchAll() as $row) {
            if (preg_match('/^OX-(\d+)$/i', (string)$row['ticket_number'], $m)) {
                $num = (int)$m[1];
                if ($num > $highest) {
                    $highest = $num;
                }
            }
        }

        $candidate = $highest + 1;
        $checkStmt = self::db()->prepare('SELECT 1 FROM readers WHERE UPPER(ticket_number) = ? LIMIT 1');
        while (true) {
            $code = 'OX-' . $candidate;
            $checkStmt->execute([$code]);
            if (!$checkStmt->fetch()) {
                return $code;
            }
            $candidate++;
        }
    }
}
