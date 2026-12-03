<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\Response;
use App\Helpers\Validator;
use App\Middleware\AuthMiddleware;
use App\Models\DigitalResourceModel;
use App\Services\DigitalLibraryService;

class DigitalResourceController
{
    public static function index(array $config): void
    {
        AuthMiddleware::requireAuth($config);
        $list = DigitalResourceModel::findAll([
            'q' => $_GET['q'] ?? null,
            'format' => $_GET['format'] ?? null,
            'category' => $_GET['category'] ?? null,
        ], $config['app_url'] ?? '');

        Response::success($list, 'Elektron resurslar yükləndi.');
    }

    public static function store(array $config): void
    {
        $actor = AuthMiddleware::requirePermission('digital.manage', $config);
        $contentType = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));

        if (str_contains($contentType, 'multipart/form-data')) {
            $input = $_POST;
            $file = $_FILES['file'] ?? null;
        } else {
            $input = Validator::jsonBody();
            $file = null;
        }

        $errors = Validator::requireFields($input, [
            'title' => 'Resursun adı',
            'author' => 'Müəllif',
        ]);
        if (!empty($errors)) {
            Response::error(reset($errors), 422, $errors);
        }

        $resource = DigitalLibraryService::createResource($input, $file, $config, $actor);
        Response::success($resource, 'Elektron resurs əlavə edildi.', 201);
    }

    public static function update(string $id, array $config): void
    {
        $actor = AuthMiddleware::requirePermission('digital.manage', $config);
        $contentType = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));

        if (str_contains($contentType, 'multipart/form-data')) {
            $input = $_POST;
            $file = $_FILES['file'] ?? null;
        } else {
            $input = Validator::jsonBody();
            $file = null;
        }

        $resource = DigitalLibraryService::updateResource($id, $input, $file, $config, $actor);
        Response::success($resource, 'Elektron resurs yeniləndi.');
    }

    public static function destroy(string $id, array $config): void
    {
        $actor = AuthMiddleware::requirePermission('digital.manage', $config);
        DigitalLibraryService::deleteResource($id, $config, $actor);
        Response::success([], 'Elektron resurs silindi.');
    }

    public static function download(string $id, array $config): void
    {
        AuthMiddleware::requireAuth($config);
        $row = DigitalResourceModel::findRawById($id);
        if (!$row) {
            Response::error('Elektron resurs tapılmadı.', 404);
        }

        $countOnly = ($_GET['countOnly'] ?? '') === '1';
        if ($countOnly) {
            $newCount = DigitalLibraryService::incrementDownload($id);
            Response::success(['downloadCount' => $newCount], 'Endirmə sayı yeniləndi.');
        }

        if ((bool)$row['is_external']) {
            DigitalLibraryService::incrementDownload($id);
            header('Location: ' . $row['file_url'], true, 302);
            exit;
        }

        $filePath = DigitalLibraryService::resolveStoredFilePath((string)$row['storage_path'], $config);
        if ($filePath === null) {
            Response::error('Fayl server yaddaşında tapılmadı.', 404);
        }

        $isInline = ($_GET['inline'] ?? '') === '1';
        if (!$isInline) {
            DigitalLibraryService::incrementDownload($id);
        }

        $downloadName = $row['original_file_name'] ?: ($row['file_name'] ?: basename($filePath));
        $downloadName = str_replace(['"', "\r", "\n"], '', $downloadName);
        $mime = $row['mime_type'] ?: 'application/octet-stream';
        $disposition = ($isInline && strtoupper((string)$row['file_format']) === 'PDF') ? 'inline' : 'attachment';

        if (!headers_sent()) {
            header('Content-Type: ' . $mime);
            header('Content-Length: ' . filesize($filePath));
            header('Content-Disposition: ' . $disposition . '; filename="' . $downloadName . '"');
            header('X-Content-Type-Options: nosniff');
            header('Cache-Control: private, max-age=300');
        }

        readfile($filePath);
        exit;
    }
}
