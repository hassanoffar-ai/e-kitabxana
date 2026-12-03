<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\Response;
use App\Helpers\Validator;
use App\Middleware\AuthMiddleware;
use App\Models\LoanModel;
use App\Models\ReaderModel;
use App\Services\CirculationService;

class ReaderController
{
    public static function index(array $config): void
    {
        AuthMiddleware::requirePermission('readers.view', $config);
        $readers = ReaderModel::findAll([
            'q' => $_GET['q'] ?? null,
            'category' => $_GET['category'] ?? null,
            'status' => $_GET['status'] ?? null,
        ]);
        Response::success($readers, 'Oxucular siyahısı yükləndi.');
    }

    public static function show(string $id, array $config): void
    {
        $auth = AuthMiddleware::requireAuth($config);
        if ($auth['actorType'] === 'reader' && $auth['id'] !== $id) {
            Response::error('Yalnız öz oxucu profilinizə baxa bilərsiniz.', 403);
        }
        if ($auth['actorType'] === 'user') {
            AuthMiddleware::requirePermission('readers.view', $config);
        }

        $reader = ReaderModel::findById($id);
        if (!$reader) {
            Response::error('Oxucu tapılmadı.', 404);
        }
        $reader['loans'] = LoanModel::findAll(['readerId' => $id]);
        Response::success($reader, 'Oxucu profili yükləndi.');
    }

    public static function store(array $config): void
    {
        $actor = AuthMiddleware::requirePermission('readers.manage', $config);
        $body = Validator::jsonBody();
        $errors = Validator::requireFields($body, [
            'firstName' => 'Ad',
            'lastName' => 'Soyad',
            'department' => 'Qrup / Şöbə',
            'phone' => 'Telefon',
        ]);

        if (!empty($body['email']) && !Validator::validateEmail((string)$body['email'])) {
            $errors['email'] = 'Düzgün e-poçt ünvanı daxil edin.';
        }

        if (!empty($errors)) {
            Response::error(reset($errors), 422, $errors);
        }

        $reader = CirculationService::createReader($body, $actor);
        Response::success($reader, 'Yeni oxucu uğurla qeydiyyata alındı.', 201);
    }

    public static function update(string $id, array $config): void
    {
        $actor = AuthMiddleware::requirePermission('readers.manage', $config);
        $body = Validator::jsonBody();

        if (!empty($body['email']) && !Validator::validateEmail((string)$body['email'])) {
            Response::error('Düzgün e-poçt ünvanı daxil edin.', 422);
        }

        $reader = CirculationService::updateReader($id, $body, $actor);
        Response::success($reader, 'Oxucu məlumatları yeniləndi.');
    }

    public static function destroy(string $id, array $config): void
    {
        $actor = AuthMiddleware::requirePermission('readers.manage', $config);
        CirculationService::deleteReader($id, $actor);
        Response::success([], 'Oxucu bazadan silindi.');
    }

    public static function nextTicket(array $config): void
    {
        AuthMiddleware::requirePermission('readers.view', $config);
        Response::success(['ticketNumber' => ReaderModel::generateNextTicketNumber()]);
    }

    public static function myProfile(array $config): void
    {
        $auth = AuthMiddleware::requireAuth($config, 'reader');
        if ($auth['actorType'] !== 'reader') {
            Response::error('Bu sorğu oxucu portalı üçündür.', 403);
        }
        $reader = ReaderModel::findById($auth['id']);
        if (!$reader) {
            Response::error('Oxucu profili tapılmadı.', 404);
        }
        Response::success($reader, 'Oxucu profili yükləndi.');
    }
}
