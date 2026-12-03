<?php
declare(strict_types=1);

namespace App\Services;

use App\Config\Database;
use App\Helpers\Security;

class ReportService
{
    public static function generate(array $filters = []): array
    {
        $pdo = Database::getConnection();
        $today = Security::bakuToday();
        $startDate = !empty($filters['startDate']) ? (string)$filters['startDate'] : '2000-01-01';
        $endDate = !empty($filters['endDate']) ? (string)$filters['endDate'] : $today;

        // Summary stats
        $totalCopies = (int)$pdo->query("SELECT COUNT(*) FROM book_copies WHERE status <> 'Silinib'")->fetchColumn();
        $inLibrary = (int)$pdo->query("SELECT COUNT(*) FROM book_copies WHERE status = 'Fondda'")->fetchColumn();
        $inUse = (int)$pdo->query("SELECT COUNT(*) FROM loans WHERE status IN ('Aktiv', 'Gecikib')")->fetchColumn();

        $overdueStmt = $pdo->prepare(
            "SELECT COUNT(*) FROM loans WHERE status IN ('Aktiv', 'Gecikib') AND due_date < ?"
        );
        $overdueStmt->execute([$today]);
        $overdue = (int)$overdueStmt->fetchColumn();

        $newStmt = $pdo->prepare('SELECT COUNT(*) FROM book_copies WHERE added_date >= ? AND added_date <= ?');
        $newStmt->execute([$startDate, $endDate]);
        $newlyAddedCopies = (int)$newStmt->fetchColumn();

        $teacherReaders = (int)$pdo->query("SELECT COUNT(*) FROM readers WHERE category = 'Müəllim' OR role = 'teacher'")->fetchColumn();
        $studentReaders = (int)$pdo->query("SELECT COUNT(*) FROM readers WHERE category = 'Tələbə' OR role = 'student'")->fetchColumn();
        $activeReaders = (int)$pdo->query("SELECT COUNT(*) FROM readers WHERE status IN ('active', 'Aktiv')")->fetchColumn();
        $eResources = (int)$pdo->query('SELECT COUNT(*) FROM digital_resources')->fetchColumn();

        // Circulation records in period
        $circStmt = $pdo->prepare(
            "SELECT id, inventory_number, book_title, book_author, reader_name, reader_ticket,
                    issue_date, due_date, return_date, status
             FROM loans
             WHERE issue_date >= ? AND issue_date <= ?
             ORDER BY issue_date DESC, created_at DESC"
        );
        $circStmt->execute([$startDate, $endDate]);
        $circulation = [];
        foreach ($circStmt->fetchAll() as $row) {
            $isReturned = !empty($row['return_date']) || $row['status'] === 'Qaytarılıb';
            $isOverdue = !$isReturned && $row['due_date'] < $today;
            $statusLabel = 'Götürülüb (İstifadədə)';
            if ($isReturned) {
                $statusLabel = 'Qaytarılıb';
            } elseif ($isOverdue) {
                $days = max(1, (int)round((strtotime($today) - strtotime($row['due_date'])) / 86400));
                $statusLabel = "Gecikir ({$days} gün)";
            }

            $circulation[] = [
                'id' => $row['id'],
                'inventoryNumber' => $row['inventory_number'],
                'title' => $row['book_title'],
                'author' => $row['book_author'],
                'readerName' => $row['reader_name'],
                'readerTicket' => $row['reader_ticket'],
                'issueDate' => $row['issue_date'],
                'dueDate' => $row['due_date'],
                'returnDate' => $row['return_date'],
                'status' => $statusLabel,
            ];
        }

        // Category breakdown
        $catStats = $pdo->query(
            "SELECT category, COUNT(*) AS titles_count, COALESCE(SUM(copies_count), 0) AS copies_count,
                    COALESCE(SUM(available_count), 0) AS available_count
             FROM books
             WHERE is_archived = 0
             GROUP BY category
             ORDER BY copies_count DESC"
        )->fetchAll();

        return [
            'period' => [
                'startDate' => $startDate,
                'endDate' => $endDate,
            ],
            'summary' => [
                'totalCopies' => $totalCopies,
                'inLibrary' => $inLibrary,
                'inUse' => $inUse,
                'overdue' => $overdue,
                'newlyAddedCopies' => $newlyAddedCopies,
                'teacherReaders' => $teacherReaders,
                'studentReaders' => $studentReaders,
                'activeReaders' => $activeReaders,
                'eResources' => $eResources,
            ],
            'circulation' => $circulation,
            'categories' => array_map(fn($c) => [
                'category' => $c['category'],
                'titlesCount' => (int)$c['titles_count'],
                'copiesCount' => (int)$c['copies_count'],
                'availableCount' => (int)$c['available_count'],
            ], $catStats),
        ];
    }

    public static function exportCsv(array $filters = []): string
    {
        $report = self::generate($filters);
        $out = fopen('php://temp', 'r+');
        // UTF-8 BOM for Microsoft Excel compatibility with Azerbaijani characters
        fwrite($out, "\xEF\xBB\xBF");
        fputcsv($out, [
            'İnventar №',
            'Nəşrin Adı',
            'Müəllif',
            'Oxucu',
            'Bilet №',
            'Verilmə Tarixi',
            'Son Qaytarılma Tarixi',
            'Qaytarılma Tarixi',
            'Status',
        ]);

        foreach ($report['circulation'] as $row) {
            fputcsv($out, [
                $row['inventoryNumber'],
                $row['title'],
                $row['author'],
                $row['readerName'],
                $row['readerTicket'],
                $row['issueDate'],
                $row['dueDate'],
                $row['returnDate'] ?? '—',
                $row['status'],
            ]);
        }

        rewind($out);
        $csv = (string)stream_get_contents($out);
        fclose($out);
        return $csv;
    }
}
