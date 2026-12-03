<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\Response;
use App\Helpers\Validator;
use App\Middleware\AuthMiddleware;
use App\Models\CopyModel;
use App\Services\BookService;

class CopyController
{
    public static function index(array $config): void
    {
        AuthMiddleware::requireAuth($config);
        $copies = CopyModel::findAll([
            'bookId' => $_GET['bookId'] ?? null,
            'q' => $_GET['q'] ?? null,
            'shelf' => $_GET['shelf'] ?? null,
            'status' => $_GET['status'] ?? null,
            'condition' => $_GET['condition'] ?? null,
            'auditStatus' => $_GET['auditStatus'] ?? null,
        ]);
        Response::success($copies, 'Fiziki nüsxələr yükləndi.');
    }

    public static function store(array $config): void
    {
        $actor = AuthMiddleware::requirePermission('copies.manage', $config);
        $body = Validator::jsonBody();
        $errors = Validator::requireFields($body, [
            'bookId' => 'Kitab',
        ]);

        if (!empty($body['condition']) && !Validator::validateEnum((string)$body['condition'], ['Əla', 'Yaxşı', 'Təmirə ehtiyac var', 'Yararsız'])) {
            $errors['condition'] = 'Etibarsız fiziki vəziyyət seçildi.';
        }
        if (!empty($body['status']) && !Validator::validateEnum((string)$body['status'], ['Fondda', 'Oxucuda', 'Silinib', 'İtmiş'])) {
            $errors['status'] = 'Etibarsız nüsxə statusu seçildi.';
        }

        if (!empty($errors)) {
            Response::error(reset($errors), 422, $errors);
        }

        $copy = BookService::createCopy($body, $actor);
        Response::success($copy, 'Yeni fiziki nüsxə əlavə edildi.', 201);
    }

    public static function update(string $id, array $config): void
    {
        $actor = AuthMiddleware::requirePermission('copies.manage', $config);
        $body = Validator::jsonBody();

        if (!empty($body['condition']) && !Validator::validateEnum((string)$body['condition'], ['Əla', 'Yaxşı', 'Təmirə ehtiyac var', 'Yararsız'])) {
            Response::error('Etibarsız fiziki vəziyyət dəyəri.', 422);
        }
        if (!empty($body['status']) && !Validator::validateEnum((string)$body['status'], ['Fondda', 'Oxucuda', 'Silinib', 'İtmiş'])) {
            Response::error('Etibarsız nüsxə statusu.', 422);
        }

        $copy = BookService::updateCopy($id, $body, $actor);
        Response::success($copy, 'Nüsxə məlumatları yeniləndi.');
    }

    public static function destroy(string $id, array $config): void
    {
        $actor = AuthMiddleware::requirePermission('copies.manage', $config);
        BookService::deleteCopy($id, $actor);
        Response::success([], 'Fiziki nüsxə silindi.');
    }
}
