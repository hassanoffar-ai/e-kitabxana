<?php
declare(strict_types=1);

use App\Controllers\AuthController;
use App\Controllers\BookController;
use App\Controllers\CopyController;
use App\Controllers\DashboardController;
use App\Controllers\DigitalResourceController;
use App\Controllers\InventoryController;
use App\Controllers\LoanController;
use App\Controllers\ReaderController;
use App\Controllers\ReportController;
use App\Controllers\ReservationController;
use App\Controllers\SystemController;
use App\Helpers\Response;

return function (string $method, string $path, array $config): void {
    // Health & Connectivity
    if ($method === 'GET' && ($path === '/' || $path === '/api/v1' || $path === '/api/v1/health')) {
        SystemController::health();
        return;
    }

    // Auth Routes
    if ($method === 'POST' && $path === '/api/v1/auth/login') {
        AuthController::login($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/auth/reader/login') {
        AuthController::readerLogin($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/auth/register') {
        AuthController::register();
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/auth/logout') {
        AuthController::logout($config, 'admin');
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/auth/reader/logout') {
        AuthController::logout($config, 'reader');
        return;
    }
    if ($method === 'GET' && $path === '/api/v1/auth/me') {
        AuthController::me($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/auth/setup-admin') {
        AuthController::setupAdmin($config);
        return;
    }

    // Dashboard
    if ($method === 'GET' && $path === '/api/v1/dashboard') {
        DashboardController::index($config);
        return;
    }

    // Books
    if ($method === 'GET' && $path === '/api/v1/books') {
        BookController::index($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/books') {
        BookController::store($config);
        return;
    }
    if (preg_match('#^/api/v1/books/([^/]+)$#', $path, $m)) {
        $id = urldecode($m[1]);
        if ($method === 'GET') {
            BookController::show($id, $config);
            return;
        }
        if ($method === 'PUT' || $method === 'PATCH') {
            BookController::update($id, $config);
            return;
        }
        if ($method === 'DELETE') {
            BookController::destroy($id, $config);
            return;
        }
    }

    // Copies
    if ($method === 'GET' && $path === '/api/v1/copies') {
        CopyController::index($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/copies') {
        CopyController::store($config);
        return;
    }
    if (preg_match('#^/api/v1/copies/([^/]+)$#', $path, $m)) {
        $id = urldecode($m[1]);
        if ($method === 'PUT' || $method === 'PATCH') {
            CopyController::update($id, $config);
            return;
        }
        if ($method === 'DELETE') {
            CopyController::destroy($id, $config);
            return;
        }
    }

    // Readers
    if ($method === 'GET' && $path === '/api/v1/readers') {
        ReaderController::index($config);
        return;
    }
    if ($method === 'GET' && $path === '/api/v1/readers/next-ticket') {
        ReaderController::nextTicket($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/readers') {
        ReaderController::store($config);
        return;
    }
    if (preg_match('#^/api/v1/readers/([^/]+)$#', $path, $m)) {
        $id = urldecode($m[1]);
        if ($method === 'GET') {
            ReaderController::show($id, $config);
            return;
        }
        if ($method === 'PUT' || $method === 'PATCH') {
            ReaderController::update($id, $config);
            return;
        }
        if ($method === 'DELETE') {
            ReaderController::destroy($id, $config);
            return;
        }
    }

    // Reader Portal self-service endpoints
    if ($method === 'GET' && $path === '/api/v1/reader/profile') {
        ReaderController::myProfile($config);
        return;
    }
    if ($method === 'GET' && $path === '/api/v1/reader/loans') {
        LoanController::myLoans($config);
        return;
    }
    if ($method === 'GET' && $path === '/api/v1/reader/reservations') {
        ReservationController::myReservations($config);
        return;
    }

    // Loans (Circulation)
    if ($method === 'GET' && $path === '/api/v1/loans') {
        LoanController::index($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/loans/issue') {
        LoanController::issue($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/loans/return') {
        LoanController::returnLoan($config);
        return;
    }

    // Reservations
    if ($method === 'GET' && $path === '/api/v1/reservations') {
        ReservationController::index($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/reservations') {
        ReservationController::store($config);
        return;
    }
    if ($method === 'PATCH' && preg_match('#^/api/v1/reservations/([^/]+)/status$#', $path, $m)) {
        ReservationController::updateStatus(urldecode($m[1]), $config);
        return;
    }

    // Digital Resources
    if ($method === 'GET' && $path === '/api/v1/digital-resources') {
        DigitalResourceController::index($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/digital-resources') {
        DigitalResourceController::store($config);
        return;
    }
    if (preg_match('#^/api/v1/digital-resources/([^/]+)/download$#', $path, $m)) {
        if ($method === 'GET' || $method === 'POST') {
            DigitalResourceController::download(urldecode($m[1]), $config);
            return;
        }
    }
    if (preg_match('#^/api/v1/digital-resources/([^/]+)$#', $path, $m)) {
        $id = urldecode($m[1]);
        // POST with _method=PUT or multipart update support for PHP
        if ($method === 'PUT' || $method === 'PATCH' || $method === 'POST') {
            DigitalResourceController::update($id, $config);
            return;
        }
        if ($method === 'DELETE') {
            DigitalResourceController::destroy($id, $config);
            return;
        }
    }

    // Inventory
    if ($method === 'GET' && $path === '/api/v1/inventory') {
        InventoryController::index($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/inventory/verify') {
        InventoryController::verify($config);
        return;
    }
    if ($method === 'GET' && $path === '/api/v1/inventory/history') {
        InventoryController::history($config);
        return;
    }

    // Reports
    if ($method === 'GET' && $path === '/api/v1/reports') {
        ReportController::index($config);
        return;
    }
    if ($method === 'GET' && $path === '/api/v1/reports/export') {
        ReportController::export($config);
        return;
    }

    // Activity logs, Sync, AI Assistant, Migration
    if ($method === 'GET' && $path === '/api/v1/activity-logs') {
        SystemController::activityLogs($config);
        return;
    }
    if ($method === 'GET' && $path === '/api/v1/sync/status') {
        SystemController::syncStatus($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/sync') {
        SystemController::sync($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/assistant/ask') {
        SystemController::assistantAsk($config);
        return;
    }
    if ($method === 'GET' && $path === '/api/v1/migration/export') {
        SystemController::migrationExport($config);
        return;
    }
    if ($method === 'POST' && $path === '/api/v1/migration/import') {
        SystemController::migrationImport($config);
        return;
    }

    Response::error('API marşrutu tapılmadı.', 404);
};
