<?php
declare(strict_types=1);

namespace App\Services;

use App\Config\Database;
use App\Helpers\Security;
use App\Models\DigitalResourceModel;
use RuntimeException;

class DigitalLibraryService
{
    private const ALLOWED_MIME_MAP = [
        'pdf' => ['application/pdf'],
        'epub' => ['application/epub+zip', 'application/zip', 'application/octet-stream'],
        'doc' => ['application/msword', 'application/CDFV2', 'application/octet-stream'],
        'docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip', 'application/octet-stream'],
        'ppt' => ['application/vnd.ms-powerpoint', 'application/CDFV2', 'application/octet-stream'],
        'pptx' => ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/zip', 'application/octet-stream'],
        'xls' => ['application/vnd.ms-excel', 'application/CDFV2', 'application/octet-stream'],
        'xlsx' => ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/zip', 'application/octet-stream'],
    ];

    public static function uploadFile(array $file, array $config): array
    {
        if (!isset($file['error']) || is_array($file['error'])) {
            throw new RuntimeException('Fayl yüklənməsi zamanı xəta baş verdi.', 400);
        }

        if ($file['error'] !== UPLOAD_ERR_OK) {
            $msg = match ($file['error']) {
                UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'Fayl ölçüsü icazə verilən limiti aşır.',
                UPLOAD_ERR_NO_FILE => 'Heç bir fayl seçilməyib.',
                default => 'Fayl serverə yüklənərkən xəta baş verdi.',
            };
            throw new RuntimeException($msg, 400);
        }

        $maxSize = (int)($config['max_upload_size'] ?? 52428800);
        $sizeBytes = (int)($file['size'] ?? 0);
        if ($sizeBytes <= 0 || $sizeBytes > $maxSize) {
            throw new RuntimeException('Fayl ölçüsü boşdur və ya maksimum limiti (50 MB) aşır.', 400);
        }

        $originalName = basename((string)($file['name'] ?? 'document.pdf'));
        $originalName = preg_replace('/[^\w.\-\p{L} ]/u', '_', $originalName) ?: 'document.pdf';
        $ext = strtolower((string)pathinfo($originalName, PATHINFO_EXTENSION));

        $allowedExts = $config['allowed_upload_extensions'] ?? array_keys(self::ALLOWED_MIME_MAP);
        if ($ext === '' || !in_array($ext, $allowedExts, true)) {
            throw new RuntimeException('Bu fayl formatına icazə verilmir. İcazəli formatlar: ' . implode(', ', $allowedExts), 400);
        }

        // Prevent double extensions like exploit.php.pdf or executable content
        if (preg_match('/\.(php|phtml|phar|cgi|pl|py|sh|exe|bat|cmd|js|html|htm|svg)\./i', $originalName)) {
            throw new RuntimeException('Təhlükəsizlik səbəbindən bu fayl adı qəbul edilmir.', 400);
        }

        $tmpPath = (string)$file['tmp_name'];
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mimeType = $finfo ? (string)finfo_file($finfo, $tmpPath) : 'application/octet-stream';
        if ($finfo) {
            finfo_close($finfo);
        }

        $allowedMimes = self::ALLOWED_MIME_MAP[$ext] ?? [];
        if (!empty($allowedMimes) && !in_array($mimeType, $allowedMimes, true)) {
            throw new RuntimeException("Faylın MIME tipi ({$mimeType}) seçilmiş {$ext} formatına uyğun deyil.", 400);
        }

        // Check for embedded PHP tags in uploaded file header
        $head = @file_get_contents($tmpPath, false, null, 0, 512);
        if ($head !== false && (stripos($head, '<?php') !== false || stripos($head, '<?=') !== false)) {
            throw new RuntimeException('Faylda icazə verilməyən icra olunan kod aşkarlandı.', 400);
        }

        $documentsDir = $config['paths']['documents'] ?? (dirname(__DIR__) . '/storage/documents');
        if (!is_dir($documentsDir)) {
            @mkdir($documentsDir, 0750, true);
        }

        $storedName = bin2hex(random_bytes(16)) . '.' . $ext;
        $targetPath = $documentsDir . DIRECTORY_SEPARATOR . $storedName;

        if (!move_uploaded_file($tmpPath, $targetPath)) {
            if (!@rename($tmpPath, $targetPath)) {
                throw new RuntimeException('Fayl server yaddaşına yazıla bilmədi.', 500);
            }
        }

        $sizeText = $sizeBytes >= 1048576
            ? number_format($sizeBytes / 1048576, 1) . ' MB'
            : max(1, (int)round($sizeBytes / 1024)) . ' KB';

        return [
            'storagePath' => $storedName,
            'originalFileName' => $originalName,
            'fileFormat' => strtoupper($ext),
            'fileSize' => $sizeText,
            'fileSizeBytes' => $sizeBytes,
            'mimeType' => $mimeType,
        ];
    }

    public static function createResource(array $input, ?array $file, array $config, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $title = Security::sanitizeString($input['title'] ?? '');
        $author = Security::sanitizeString($input['author'] ?? '');
        $category = Security::sanitizeString($input['category'] ?? 'Ümumi') ?: 'Ümumi';
        $description = Security::sanitizeString($input['description'] ?? '');

        $storagePath = '';
        $originalFileName = Security::sanitizeString($input['originalFileName'] ?? ($input['fileName'] ?? ''));
        $fileFormat = strtoupper(Security::sanitizeString($input['fileFormat'] ?? ($input['format'] ?? 'PDF'))) ?: 'PDF';
        $fileSize = Security::sanitizeString($input['fileSize'] ?? '0 KB') ?: '0 KB';
        $fileSizeBytes = max(0, (int)($input['fileSizeBytes'] ?? 0));
        $mimeType = null;
        $fileUrl = Security::sanitizeString($input['fileUrl'] ?? '');
        $isExternal = 0;

        if ($file !== null && ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $uploaded = self::uploadFile($file, $config);
            $storagePath = $uploaded['storagePath'];
            $originalFileName = $uploaded['originalFileName'];
            $fileFormat = $uploaded['fileFormat'];
            $fileSize = $uploaded['fileSize'];
            $fileSizeBytes = $uploaded['fileSizeBytes'];
            $mimeType = $uploaded['mimeType'];
            $isExternal = 0;
        } elseif ($fileUrl !== '') {
            if (str_starts_with(strtolower($fileUrl), 'data:') || str_starts_with(strtolower($fileUrl), 'javascript:')) {
                throw new RuntimeException('Yalnız http/https keçidləri və ya serverə yüklənmiş fayllar qəbul edilir.', 400);
            }
            if (!filter_var($fileUrl, FILTER_VALIDATE_URL)) {
                throw new RuntimeException('Düzgün URL keçidi daxil edin.', 400);
            }
            $isExternal = 1;
            if ($originalFileName === '') {
                $pathPart = (string)(parse_url($fileUrl, PHP_URL_PATH) ?? '');
                $base = basename($pathPart);
                $originalFileName = $base !== '' ? $base : (preg_replace('/\s+/', '_', $title) . '.' . strtolower($fileFormat));
            }
        } else {
            throw new RuntimeException('Zəhmət olmasa fayl yükləyin və ya xarici keçid (URL) daxil edin.', 400);
        }

        $id = !empty($input['id']) ? Security::sanitizeString((string)$input['id']) : Security::generateId('dig');
        $now = Security::utcNow();
        $today = Security::bakuToday();

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare(
                "INSERT INTO digital_resources
                 (id, title, author, category, format, file_format, file_size, file_size_bytes,
                  file_url, file_name, original_file_name, storage_path, mime_type, is_external,
                  description, upload_date, download_count, uploaded_by, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)"
            );
            $stmt->execute([
                $id,
                $title,
                $author,
                $category,
                $fileFormat,
                $fileFormat,
                $fileSize,
                $fileSizeBytes,
                $isExternal ? $fileUrl : '',
                $originalFileName,
                $originalFileName,
                $storagePath,
                $mimeType,
                $isExternal,
                $description !== '' ? $description : null,
                $today,
                $actor['id'] ?? null,
                $now,
                $now,
            ]);

            ActivityService::log($actor, 'digital.create', 'digital_resource', $id, $title);
            $pdo->commit();

            $row = DigitalResourceModel::findRawById($id);
            return DigitalResourceModel::mapRow($row, $config['app_url'] ?? '');
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if ($storagePath !== '') {
                self::unlinkStoredFile($storagePath, $config);
            }
            throw $e;
        }
    }

    public static function updateResource(string $id, array $input, ?array $file, array $config, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $pdo->beginTransaction();
        $newStoragePath = null;
        try {
            $stmt = $pdo->prepare('SELECT * FROM digital_resources WHERE id = ? FOR UPDATE');
            $stmt->execute([$id]);
            $existing = $stmt->fetch();
            if (!$existing) {
                throw new RuntimeException('Elektron resurs tapılmadı.', 404);
            }

            $title = array_key_exists('title', $input) ? Security::sanitizeString((string)$input['title']) : $existing['title'];
            $author = array_key_exists('author', $input) ? Security::sanitizeString((string)$input['author']) : $existing['author'];
            $category = array_key_exists('category', $input) ? Security::sanitizeString((string)$input['category']) : $existing['category'];
            $description = array_key_exists('description', $input) ? Security::sanitizeString((string)$input['description']) : ($existing['description'] ?? '');
            $fileFormat = array_key_exists('fileFormat', $input) || array_key_exists('format', $input)
                ? strtoupper(Security::sanitizeString((string)($input['fileFormat'] ?? $input['format'])))
                : $existing['file_format'];
            $fileSize = array_key_exists('fileSize', $input) ? Security::sanitizeString((string)$input['fileSize']) : $existing['file_size'];
            $fileSizeBytes = (int)$existing['file_size_bytes'];
            $originalFileName = $existing['original_file_name'];
            $storagePath = $existing['storage_path'];
            $mimeType = $existing['mime_type'];
            $fileUrl = $existing['file_url'];
            $isExternal = (int)$existing['is_external'];
            $oldStorageToRemove = null;

            if ($file !== null && ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
                $uploaded = self::uploadFile($file, $config);
                $newStoragePath = $uploaded['storagePath'];
                if ($storagePath !== '') {
                    $oldStorageToRemove = $storagePath;
                }
                $storagePath = $uploaded['storagePath'];
                $originalFileName = $uploaded['originalFileName'];
                $fileFormat = $uploaded['fileFormat'];
                $fileSize = $uploaded['fileSize'];
                $fileSizeBytes = $uploaded['fileSizeBytes'];
                $mimeType = $uploaded['mimeType'];
                $fileUrl = '';
                $isExternal = 0;
            } elseif (!empty($input['fileUrl']) && !str_contains((string)$input['fileUrl'], '/api/v1/digital-resources/')) {
                $candidateUrl = Security::sanitizeString((string)$input['fileUrl']);
                if (str_starts_with(strtolower($candidateUrl), 'data:') || str_starts_with(strtolower($candidateUrl), 'javascript:')) {
                    throw new RuntimeException('Etibarsız fayl keçidi.', 400);
                }
                if (!filter_var($candidateUrl, FILTER_VALIDATE_URL)) {
                    throw new RuntimeException('Düzgün URL daxil edin.', 400);
                }
                if ($storagePath !== '') {
                    $oldStorageToRemove = $storagePath;
                }
                $storagePath = '';
                $fileUrl = $candidateUrl;
                $isExternal = 1;
            }

            $upd = $pdo->prepare(
                "UPDATE digital_resources
                 SET title = ?, author = ?, category = ?, format = ?, file_format = ?,
                     file_size = ?, file_size_bytes = ?, file_url = ?, file_name = ?,
                     original_file_name = ?, storage_path = ?, mime_type = ?, is_external = ?,
                     description = ?, updated_at = ?
                 WHERE id = ?"
            );
            $upd->execute([
                $title,
                $author,
                $category,
                $fileFormat,
                $fileFormat,
                $fileSize,
                $fileSizeBytes,
                $fileUrl,
                $originalFileName,
                $originalFileName,
                $storagePath,
                $mimeType,
                $isExternal,
                $description !== '' ? $description : null,
                Security::utcNow(),
                $id,
            ]);

            ActivityService::log($actor, 'digital.update', 'digital_resource', $id, $title);
            $pdo->commit();

            if ($oldStorageToRemove !== null) {
                self::unlinkStoredFile($oldStorageToRemove, $config);
            }

            $row = DigitalResourceModel::findRawById($id);
            return DigitalResourceModel::mapRow($row, $config['app_url'] ?? '');
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            if ($newStoragePath !== null) {
                self::unlinkStoredFile($newStoragePath, $config);
            }
            throw $e;
        }
    }

    public static function deleteResource(string $id, array $config, ?array $actor = null): void
    {
        $pdo = Database::getConnection();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('SELECT * FROM digital_resources WHERE id = ? FOR UPDATE');
            $stmt->execute([$id]);
            $existing = $stmt->fetch();
            if (!$existing) {
                throw new RuntimeException('Elektron resurs tapılmadı.', 404);
            }

            $pdo->prepare('DELETE FROM digital_resources WHERE id = ?')->execute([$id]);
            ActivityService::log($actor, 'digital.delete', 'digital_resource', $id, $existing['title']);
            $pdo->commit();

            if (!empty($existing['storage_path'])) {
                self::unlinkStoredFile($existing['storage_path'], $config);
            }
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function incrementDownload(string $id): int
    {
        $pdo = Database::getConnection();
        $pdo->prepare('UPDATE digital_resources SET download_count = download_count + 1 WHERE id = ?')
            ->execute([$id]);
        $stmt = $pdo->prepare('SELECT download_count FROM digital_resources WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return (int)($row['download_count'] ?? 0);
    }

    public static function resolveStoredFilePath(string $storagePath, array $config): ?string
    {
        // Prevent any directory traversal
        $safeName = basename($storagePath);
        if ($safeName === '' || $safeName !== $storagePath || str_contains($safeName, '..')) {
            return null;
        }
        $baseDir = realpath($config['paths']['documents'] ?? (dirname(__DIR__) . '/storage/documents'));
        if ($baseDir === false) {
            return null;
        }
        $full = realpath($baseDir . DIRECTORY_SEPARATOR . $safeName);
        if ($full === false || !str_starts_with($full, $baseDir . DIRECTORY_SEPARATOR) || !is_file($full)) {
            return null;
        }
        return $full;
    }

    private static function unlinkStoredFile(string $storagePath, array $config): void
    {
        $full = self::resolveStoredFilePath($storagePath, $config);
        if ($full !== null && is_file($full)) {
            @unlink($full);
        }
    }
}
