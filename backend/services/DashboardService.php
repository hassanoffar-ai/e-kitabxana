<?php
declare(strict_types=1);

namespace App\Services;

use App\Config\Database;
use App\Helpers\Security;

class DashboardService
{
    private const CATEGORY_COLORS = [
        '#4F46E5', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#64748B',
    ];

    public static function getDashboardData(): array
    {
        $pdo = Database::getConnection();
        $today = Security::bakuToday();

        // 1. Stats
        $totalTitles = (int)$pdo->query('SELECT COUNT(*) FROM books WHERE is_archived = 0')->fetchColumn();
        $totalCopies = (int)$pdo->query("SELECT COUNT(*) FROM book_copies WHERE status <> 'Silinib'")->fetchColumn();
        $availableCopies = (int)$pdo->query("SELECT COUNT(*) FROM book_copies WHERE status = 'Fondda'")->fetchColumn();
        $borrowedCopies = (int)$pdo->query("SELECT COUNT(*) FROM loans WHERE status IN ('Aktiv', 'Gecikib')")->fetchColumn();

        $overdueStmt = $pdo->prepare(
            "SELECT COUNT(*) FROM loans WHERE status = 'Gecikib' OR (status = 'Aktiv' AND due_date < ?)"
        );
        $overdueStmt->execute([$today]);
        $overdueCopies = (int)$overdueStmt->fetchColumn();

        $totalReaders = (int)$pdo->query('SELECT COUNT(*) FROM readers')->fetchColumn();
        $pendingReaders = (int)$pdo->query("SELECT COUNT(*) FROM readers WHERE status IN ('pending', 'Təsdiq gözləyir')")->fetchColumn();
        $activeReservations = (int)$pdo->query("SELECT COUNT(*) FROM reservations WHERE status IN ('Gözləyir', 'Nüsxə ayrıldı')")->fetchColumn();

        // 2. Category distribution
        $catRows = $pdo->query(
            "SELECT COALESCE(NULLIF(category, ''), 'Digər') AS name, COALESCE(SUM(copies_count), 0) AS cnt
             FROM books
             WHERE is_archived = 0
             GROUP BY COALESCE(NULLIF(category, ''), 'Digər')
             ORDER BY cnt DESC"
        )->fetchAll();

        $categories = [];
        foreach ($catRows as $idx => $row) {
            $categories[] = [
                'name' => $row['name'],
                'count' => (int)$row['cnt'],
                'color' => self::CATEGORY_COLORS[$idx % count(self::CATEGORY_COLORS)],
            ];
        }

        // 3. Overdue & approaching alerts (all active loans, prioritized by due date)
        $alertsRows = $pdo->query(
            "SELECT id, reader_name, reader_ticket, book_title, due_date
             FROM loans
             WHERE status IN ('Aktiv', 'Gecikib')
             ORDER BY due_date ASC
             LIMIT 15"
        )->fetchAll();

        $nowTs = strtotime($today);
        $overdueAlerts = [];
        foreach ($alertsRows as $row) {
            $isOverdue = $row['due_date'] < $today;
            $dueTs = strtotime($row['due_date']);
            $diffDays = $isOverdue ? max(1, (int)round(($nowTs - $dueTs) / 86400)) : 0;
            $overdueAlerts[] = [
                'id' => $row['id'],
                'readerName' => $row['reader_name'],
                'readerCard' => $row['reader_ticket'],
                'bookTitle' => $row['book_title'],
                'dueDate' => $row['due_date'],
                'daysOverdue' => $diffDays,
                'status' => $isOverdue ? 'gecikib' : 'yaxinlasir',
            ];
        }

        // 4. Recent activities (last 10 loan actions)
        $recentRows = $pdo->query(
            "SELECT id, reader_name, book_title, inventory_number, issue_date, return_date
             FROM loans
             ORDER BY COALESCE(return_date, issue_date) DESC, created_at DESC
             LIMIT 10"
        )->fetchAll();

        $recentActivities = [];
        foreach ($recentRows as $row) {
            $recentActivities[] = [
                'id' => $row['id'],
                'readerName' => $row['reader_name'],
                'bookTitle' => $row['book_title'],
                'inventoryNumber' => $row['inventory_number'],
                'action' => !empty($row['return_date']) ? 'qaytarilma' : 'verilme',
                'timestamp' => !empty($row['return_date']) ? $row['return_date'] : $row['issue_date'],
            ];
        }

        // 5. Turnover last 6 months (real SQL aggregation)
        $monthMap = [];
        $issuedRows = $pdo->query(
            "SELECT LEFT(issue_date, 7) AS m, COUNT(*) AS cnt FROM loans GROUP BY LEFT(issue_date, 7)"
        )->fetchAll();
        foreach ($issuedRows as $r) {
            if ($r['m']) {
                $monthMap[$r['m']] = ['borrowed' => (int)$r['cnt'], 'returned' => 0];
            }
        }

        $returnedRows = $pdo->query(
            "SELECT LEFT(return_date, 7) AS m, COUNT(*) AS cnt FROM loans WHERE return_date IS NOT NULL GROUP BY LEFT(return_date, 7)"
        )->fetchAll();
        foreach ($returnedRows as $r) {
            if ($r['m']) {
                if (!isset($monthMap[$r['m']])) {
                    $monthMap[$r['m']] = ['borrowed' => 0, 'returned' => 0];
                }
                $monthMap[$r['m']]['returned'] = (int)$r['cnt'];
            }
        }

        ksort($monthMap);
        $last6 = array_slice($monthMap, -6, 6, true);
        $turnover = [];
        foreach ($last6 as $period => $counts) {
            $turnover[] = [
                'period' => $period,
                'borrowed' => $counts['borrowed'],
                'returned' => $counts['returned'],
            ];
        }

        return [
            'stats' => [
                'totalTitles' => $totalTitles,
                'totalCopies' => $totalCopies,
                'availableCopies' => $availableCopies,
                'borrowedCopies' => $borrowedCopies,
                'overdueCopies' => $overdueCopies,
                'totalReaders' => $totalReaders,
                'pendingReaders' => $pendingReaders,
                'activeReservations' => $activeReservations,
            ],
            'turnover' => $turnover,
            'categories' => $categories,
            'overdueAlerts' => $overdueAlerts,
            'recentActivities' => $recentActivities,
        ];
    }
}
