<?php
declare(strict_types=1);

namespace App\Models;

use App\Helpers\Security;

class BookModel extends BaseModel
{
    public static function mapRow(array $row): array
    {
        return [
            'id' => $row['id'],
            'title' => $row['title'],
            'author' => $row['author'],
            'isbn' => $row['isbn'] ?? '',
            'udk' => $row['udk'] ?? '',
            'category' => $row['category'],
            'publisher' => $row['publisher'] ?? '',
            'year' => $row['publication_year'] ?? '',
            'pages' => $row['pages'] !== null ? (int)$row['pages'] : null,
            'language' => $row['language'],
            'copiesCount' => (int)$row['copies_count'],
            'availableCount' => (int)$row['available_count'],
            'initialShelf' => $row['initial_shelf'],
            'description' => $row['description'] ?? '',
            'isArchived' => (bool)$row['is_archived'],
            'createdAt' => Security::toIsoUtc($row['created_at'] ?? null),
            'updatedAt' => Security::toIsoUtc($row['updated_at'] ?? null),
        ];
    }

    public static function findAll(array $filters = []): array
    {
        $pdo = self::db();
        $where = [];
        $params = [];

        $includeArchived = !empty($filters['includeArchived']);
        if (!$includeArchived) {
            $where[] = 'is_archived = 0';
        }

        if (!empty($filters['q'])) {
            $q = '%' . trim((string)$filters['q']) . '%';
            $where[] = '(title LIKE ? OR author LIKE ? OR isbn LIKE ? OR udk LIKE ? OR category LIKE ? OR description LIKE ?)';
            array_push($params, $q, $q, $q, $q, $q, $q);
        }

        if (!empty($filters['author'])) {
            $where[] = 'author LIKE ?';
            $params[] = '%' . trim((string)$filters['author']) . '%';
        }

        if (!empty($filters['category']) && $filters['category'] !== 'all') {
            $where[] = 'category = ?';
            $params[] = (string)$filters['category'];
        }

        if (!empty($filters['language']) && $filters['language'] !== 'all') {
            $where[] = 'language = ?';
            $params[] = (string)$filters['language'];
        }

        if (!empty($filters['year'])) {
            $where[] = 'publication_year LIKE ?';
            $params[] = '%' . trim((string)$filters['year']) . '%';
        }

        if (!empty($filters['onlyAvailable'])) {
            $where[] = 'available_count > 0';
        }

        $sql = 'SELECT * FROM books';
        if ($where) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY created_at DESC';

        if (!empty($filters['limit'])) {
            $limit = max(1, min(1000, (int)$filters['limit']));
            $offset = max(0, (int)($filters['offset'] ?? 0));
            $sql .= " LIMIT {$limit} OFFSET {$offset}";
        }

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        return array_map([self::class, 'mapRow'], $stmt->fetchAll());
    }

    public static function findById(string $id): ?array
    {
        $stmt = self::db()->prepare('SELECT * FROM books WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row ? self::mapRow($row) : null;
    }

    public static function recalculateCounts(string $bookId): void
    {
        $pdo = self::db();
        $stmt = $pdo->prepare(
            "SELECT
                SUM(CASE WHEN status NOT IN ('Silinib', 'İtmiş') THEN 1 ELSE 0 END) AS total_active,
                SUM(CASE WHEN status = 'Fondda' THEN 1 ELSE 0 END) AS available_total
             FROM book_copies
             WHERE book_id = ?"
        );
        $stmt->execute([$bookId]);
        $counts = $stmt->fetch();

        $total = (int)($counts['total_active'] ?? 0);
        $available = (int)($counts['available_total'] ?? 0);

        $upd = $pdo->prepare('UPDATE books SET copies_count = ?, available_count = ? WHERE id = ?');
        $upd->execute([$total, $available, $bookId]);
    }
}
