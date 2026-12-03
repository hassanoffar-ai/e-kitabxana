<?php
declare(strict_types=1);

namespace App\Models;

use App\Helpers\Security;

class DigitalResourceModel extends BaseModel
{
    public static function mapRow(array $row, string $appUrl = ''): array
    {
        $isExternal = (bool)$row['is_external'];
        $fileUrl = $row['file_url'] ?? '';
        if (!$isExternal && !empty($row['storage_path'])) {
            $base = rtrim($appUrl, '/');
            $fileUrl = ($base !== '' ? $base : '') . '/api/v1/digital-resources/' . urlencode($row['id']) . '/download';
        }

        $downloads = (int)$row['download_count'];

        return [
            'id' => $row['id'],
            'title' => $row['title'],
            'author' => $row['author'],
            'category' => $row['category'],
            'format' => $row['format'],
            'fileFormat' => $row['file_format'],
            'fileSize' => $row['file_size'],
            'fileUrl' => $fileUrl,
            'fileName' => $row['file_name'],
            'originalFileName' => $row['original_file_name'],
            'storagePath' => $row['storage_path'],
            'isExternal' => $isExternal,
            'description' => $row['description'] ?? '',
            'uploadDate' => $row['upload_date'],
            'createdAt' => Security::toIsoUtc($row['created_at'] ?? null),
            'downloadCount' => $downloads,
            'downloadsCount' => $downloads,
        ];
    }

    public static function findAll(array $filters = [], string $appUrl = ''): array
    {
        $where = [];
        $params = [];

        if (!empty($filters['q'])) {
            $q = '%' . trim((string)$filters['q']) . '%';
            $where[] = '(title LIKE ? OR author LIKE ? OR description LIKE ? OR category LIKE ?)';
            array_push($params, $q, $q, $q, $q);
        }

        if (!empty($filters['format']) && $filters['format'] !== 'all') {
            $where[] = 'format = ?';
            $params[] = (string)$filters['format'];
        }

        if (!empty($filters['category']) && $filters['category'] !== 'all') {
            $where[] = 'category = ?';
            $params[] = (string)$filters['category'];
        }

        $sql = 'SELECT * FROM digital_resources';
        if ($where) {
            $sql .= ' WHERE ' . implode(' AND ', $where);
        }
        $sql .= ' ORDER BY created_at DESC';

        $stmt = self::db()->prepare($sql);
        $stmt->execute($params);
        return array_map(fn(array $r) => self::mapRow($r, $appUrl), $stmt->fetchAll());
    }

    public static function findRawById(string $id): ?array
    {
        $stmt = self::db()->prepare('SELECT * FROM digital_resources WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row ?: null;
    }
}
