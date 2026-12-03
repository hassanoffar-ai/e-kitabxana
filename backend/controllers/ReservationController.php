<?php
declare(strict_types=1);

namespace App\Controllers;

use App\Helpers\Response;
use App\Helpers\Validator;
use App\Middleware\AuthMiddleware;
use App\Models\ReservationModel;
use App\Services\CirculationService;

class ReservationController
{
    public static function index(array $config): void
    {
        AuthMiddleware::requirePermission('reservations.view', $config);
        $list = ReservationModel::findAll([
            'status' => $_GET['status'] ?? null,
            'readerId' => $_GET['readerId'] ?? null,
            'q' => $_GET['q'] ?? null,
        ]);
        Response::success($list, 'Rezervasiyalar yükləndi.');
    }

    public static function store(array $config): void
    {
        $auth = AuthMiddleware::requireAuth($config);
        $body = Validator::jsonBody();

        if ($auth['actorType'] === 'reader') {
            $body['readerId'] = $auth['id'];
        } else {
            AuthMiddleware::requirePermission('reservations.manage', $config);
        }

        $errors = Validator::requireFields($body, [
            'readerId' => 'Oxucu',
            'bookId' => 'Kitab',
        ]);
        if (!empty($errors)) {
            Response::error(reset($errors), 422, $errors);
        }

        $res = CirculationService::createReservation($body, $auth);
        Response::success($res, 'Rezervasiya uğurla yaradıldı.', 201);
    }

    public static function updateStatus(string $id, array $config): void
    {
        $actor = AuthMiddleware::requirePermission('reservations.manage', $config);
        $body = Validator::jsonBody();
        $status = (string)($body['status'] ?? '');

        if (!Validator::validateEnum($status, ['Gözləyir', 'Nüsxə ayrıldı', 'Ləğv edildi', 'Tamamlandı'])) {
            Response::error('Etibarsız rezervasiya statusu.', 422);
        }

        $res = CirculationService::updateReservationStatus($id, $body, $actor);
        Response::success($res, 'Rezervasiya statusu yeniləndi.');
    }

    public static function myReservations(array $config): void
    {
        $auth = AuthMiddleware::requireAuth($config, 'reader');
        if ($auth['actorType'] !== 'reader') {
            Response::error('Bu sorğu oxucu portalı üçündür.', 403);
        }
        $list = ReservationModel::findAll(['readerId' => $auth['id']]);
        Response::success($list, 'Oxucu rezervasiyaları yükləndi.');
    }
}
