<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\Response;
use App\Helpers\Validator;
use App\Middleware\AuthMiddleware;
use App\Models\BookModel;
use App\Models\CopyModel;
use App\Services\BookService;

class BookController
{
    public static function index(array $config): void
    {
        AuthMiddleware::requireAuth($config);
        $books = BookModel::findAll([
            'q' => $_GET['q'] ?? null,
            'author' => $_GET['author'] ?? null,
            'category' => $_GET['category'] ?? null,
            'language' => $_GET['language'] ?? null,
            'year' => $_GET['year'] ?? null,
            'onlyAvailable' => ($_GET['onlyAvailable'] ?? '') === '1' || ($_GET['onlyAvailable'] ?? '') === 'true',
            'includeArchived' => ($_GET['includeArchived'] ?? '') === '1',
            'limit' => $_GET['limit'] ?? null,
            'offset' => $_GET['offset'] ?? null,
        ]);
        Response::success($books, 'Kitablar uğurla yükləndi.');
    }

    public static function show(string $id, array $config): void
    {
        AuthMiddleware::requireAuth($config);
        $book = BookModel::findById($id);
        if (!$book) {
            Response::error('Kitab tapılmadı.', 404);
        }
        $book['copies'] = CopyModel::findAll(['bookId' => $id]);
        Response::success($book, 'Kitab məlumatları tapıldı.');
    }

    public static function store(array $config): void
    {
        $actor = AuthMiddleware::requirePermission('books.manage', $config);
        $body = Validator::jsonBody();
        $errors = Validator::requireFields($body, [
            'title' => 'Kitabın başlığı',
            'author' => 'Müəllif',
        ]);

        $copiesCount = (int)($body['initialCopiesCount'] ?? 1);
        if ($copiesCount < 1 || $copiesCount > 1000) {
            $errors['initialCopiesCount'] = 'Nüsxə sayı 1 ilə 1000 arasında olmalıdır.';
        }

        if (!empty($errors)) {
            Response::error(reset($errors), 422, $errors);
        }

        $result = BookService::createBookWithCopies($body, $actor);
        Response::success($result, 'Kitab və fiziki nüsxələr uğurla yaradıldı.', 201);
    }

    public static function update(string $id, array $config): void
    {
        $actor = AuthMiddleware::requirePermission('books.manage', $config);
        $body = Validator::jsonBody();
        if (isset($body['title']) && trim((string)$body['title']) === '') {
            Response::error('Kitabın başlığı boş ola bilməz.', 422, ['title' => 'Kitabın başlığı tələb olunur.']);
        }
        if (isset($body['author']) && trim((string)$body['author']) === '') {
            Response::error('Müəllif adı boş ola bilməz.', 422, ['author' => 'Müəllif adı tələb olunur.']);
        }

        $book = BookService::updateBook($id, $body, $actor);
        Response::success($book, 'Kitab məlumatları yeniləndi.');
    }

    public static function destroy(string $id, array $config): void
    {
        $actor = AuthMiddleware::requirePermission('books.manage', $config);
        $archiveOnly = ($_GET['archive'] ?? '') === '1' || ($_GET['archive'] ?? '') === 'true';
        $result = BookService::deleteOrArchiveBook($id, $archiveOnly, $actor);
        $msg = $result['archived']
            ? 'Kitab arxivləşdirildi (tarixi dövriyyə qeydləri qorunur).'
            : 'Kitab və əlaqəli nüsxələr bazadan silindi.';
        Response::success($result, $msg);
    }
}
