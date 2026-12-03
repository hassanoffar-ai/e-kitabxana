<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\Response;
use App\Helpers\Validator;
use App\Middleware\AuthMiddleware;
use App\Models\LoanModel;
use App\Services\CirculationService;

class LoanController
{
    public static function index(array $config): void
    {
        AuthMiddleware::requirePermission('loans.view', $config);
        $loans = LoanModel::findAll([
            'status' => $_GET['status'] ?? null,
            'readerId' => $_GET['readerId'] ?? null,
            'q' => $_GET['q'] ?? null,
        ]);
        Response::success($loans, 'Dövriyyə siyahısı yükləndi.');
    }

    public static function issue(array $config): void
    {
        $actor = AuthMiddleware::requirePermission('loans.manage', $config);
        $body = Validator::jsonBody();
        $errors = Validator::requireFields($body, [
            'readerId' => 'Oxucu',
            'copyId' => 'Fiziki nüsxə',
        ]);

        if (!empty($body['customDueDate']) && !Validator::validateDate((string)$body['customDueDate'])) {
            $errors['customDueDate'] = 'Son qaytarılma tarixi YYYY-MM-DD formatında olmalıdır.';
        }

        if (!empty($errors)) {
            Response::error(reset($errors), 422, $errors);
        }

        $loan = CirculationService::issueBook($body, $actor);
        Response::success($loan, 'Kitab oxucuya uğurla verildi.', 201);
    }

    public static function returnLoan(array $config): void
    {
        $actor = AuthMiddleware::requirePermission('loans.manage', $config);
        $body = Validator::jsonBody();
        $errors = Validator::requireFields($body, [
            'loanId' => 'İstiqraz ID',
            'conditionAtReturn' => 'Qaytarılma vəziyyəti',
        ]);

        if (
            !empty($body['conditionAtReturn']) &&
            !Validator::validateEnum((string)$body['conditionAtReturn'], ['Əla', 'Yaxşı', 'Təmirə ehtiyac var', 'Yararsız'])
        ) {
            $errors['conditionAtReturn'] = 'Etibarsız fiziki vəziyyət seçildi.';
        }

        if (!empty($errors)) {
            Response::error(reset($errors), 422, $errors);
        }

        $loan = CirculationService::returnBook($body, $actor);
        Response::success($loan, 'Kitab uğurla fonda geri qəbul edildi.');
    }

    public static function myLoans(array $config): void
    {
        $auth = AuthMiddleware::requireAuth($config, 'reader');
        if ($auth['actorType'] !== 'reader') {
            Response::error('Bu sorğu oxucu portalı üçündür.', 403);
        }
        $loans = LoanModel::findAll(['readerId' => $auth['id']]);
        Response::success($loans, 'Oxucu istiqrazları yükləndi.');
    }
}
