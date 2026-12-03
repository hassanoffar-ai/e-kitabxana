<?php
declare(strict_types=1);

namespace App\Services;

use App\Config\Database;
use App\Helpers\Security;
use App\Models\BookModel;
use RuntimeException;

class MigrationService
{
    public static function importPayload(array $payload, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $books = is_array($payload['books'] ?? null) ? $payload['books'] : [];
        $copies = is_array($payload['copies'] ?? null) ? $payload['copies'] : [];
        $readers = is_array($payload['readers'] ?? null) ? $payload['readers'] : [];
        $loans = is_array($payload['loans'] ?? null) ? $payload['loans'] : [];
        $reservations = is_array($payload['reservations'] ?? null) ? $payload['reservations'] : [];
        $digitalResources = is_array($payload['digitalResources'] ?? null) ? $payload['digitalResources'] : [];
        $syncLogs = is_array($payload['syncLogs'] ?? null) ? $payload['syncLogs'] : [];

        $report = [
            'books' => ['inserted' => 0, 'skipped' => 0],
            'copies' => ['inserted' => 0, 'skipped' => 0],
            'readers' => ['inserted' => 0, 'skipped' => 0],
            'loans' => ['inserted' => 0, 'skipped' => 0],
            'reservations' => ['inserted' => 0, 'skipped' => 0],
            'digitalResources' => ['inserted' => 0, 'skipped' => 0],
            'syncLogs' => ['inserted' => 0, 'skipped' => 0],
            'warnings' => [],
        ];

        $pdo->beginTransaction();
        try {
            $now = Security::utcNow();
            $today = Security::bakuToday();

            // 1. Books
            $chkBook = $pdo->prepare('SELECT id FROM books WHERE id = ? LIMIT 1');
            $insBook = $pdo->prepare(
                "INSERT INTO books
                 (id, title, author, isbn, udk, category, publisher, publication_year, pages,
                  language, copies_count, available_count, initial_shelf, description, is_archived, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)"
            );

            $touchedBookIds = [];
            foreach ($books as $b) {
                $id = Security::sanitizeString((string)($b['id'] ?? ''));
                $title = Security::sanitizeString((string)($b['title'] ?? ''));
                $author = Security::sanitizeString((string)($b['author'] ?? ''));
                if ($id === '' || $title === '' || $author === '') {
                    $report['books']['skipped']++;
                    continue;
                }
                $chkBook->execute([$id]);
                if ($chkBook->fetch()) {
                    $report['books']['skipped']++;
                    continue;
                }

                $createdAt = !empty($b['createdAt']) ? gmdate('Y-m-d H:i:s', strtotime((string)$b['createdAt']) ?: time()) : $now;
                $insBook->execute([
                    $id,
                    $title,
                    $author,
                    !empty($b['isbn']) ? Security::sanitizeString((string)$b['isbn']) : null,
                    !empty($b['udk']) ? Security::sanitizeString((string)$b['udk']) : null,
                    Security::sanitizeString((string)($b['category'] ?? 'Digər')) ?: 'Digər',
                    !empty($b['publisher']) ? Security::sanitizeString((string)$b['publisher']) : null,
                    isset($b['year']) && $b['year'] !== '' ? Security::sanitizeString((string)$b['year']) : null,
                    !empty($b['pages']) ? (int)$b['pages'] : null,
                    Security::sanitizeString((string)($b['language'] ?? 'Azərbaycan')) ?: 'Azərbaycan',
                    (int)($b['copiesCount'] ?? 0),
                    (int)($b['availableCount'] ?? 0),
                    Security::sanitizeString((string)($b['initialShelf'] ?? 'Zal 1, Rəf A-1')) ?: 'Zal 1, Rəf A-1',
                    !empty($b['description']) ? Security::sanitizeString((string)$b['description']) : null,
                    $createdAt,
                    $now,
                ]);
                $touchedBookIds[$id] = true;
                $report['books']['inserted']++;
            }

            // 2. Copies
            $chkCopy = $pdo->prepare('SELECT id FROM book_copies WHERE id = ? OR UPPER(inventory_number) = ? LIMIT 1');
            $insCopy = $pdo->prepare(
                "INSERT INTO book_copies
                 (id, book_id, book_title, book_author, inventory_number, shelf_location,
                  `condition`, status, added_date, last_audit_date, audit_status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
            );
            foreach ($copies as $c) {
                $id = Security::sanitizeString((string)($c['id'] ?? ''));
                $bookId = Security::sanitizeString((string)($c['bookId'] ?? ''));
                $inv = strtoupper(Security::sanitizeString((string)($c['inventoryNumber'] ?? '')));
                if ($id === '' || $bookId === '' || $inv === '') {
                    $report['copies']['skipped']++;
                    continue;
                }
                $chkBook->execute([$bookId]);
                if (!$chkBook->fetch()) {
                    $report['copies']['skipped']++;
                    $report['warnings'][] = "Nüsxə ({$inv}) üçün kitab tapılmadı: {$bookId}";
                    continue;
                }
                $chkCopy->execute([$id, $inv]);
                if ($chkCopy->fetch()) {
                    $report['copies']['skipped']++;
                    continue;
                }
                $cond = in_array($c['condition'] ?? '', ['Əla', 'Yaxşı', 'Təmirə ehtiyac var', 'Yararsız'], true) ? $c['condition'] : 'Yaxşı';
                $status = in_array($c['status'] ?? '', ['Fondda', 'Oxucuda', 'Silinib', 'İtmiş'], true) ? $c['status'] : 'Fondda';
                $auditStatus = ($c['auditStatus'] ?? '') === 'Yoxlanılıb' ? 'Yoxlanılıb' : 'Gözləyir';
                $insCopy->execute([
                    $id,
                    $bookId,
                    Security::sanitizeString((string)($c['bookTitle'] ?? '')),
                    Security::sanitizeString((string)($c['bookAuthor'] ?? '')),
                    $inv,
                    Security::sanitizeString((string)($c['shelfLocation'] ?? 'Zal 1, Rəf A-1')),
                    $cond,
                    $status,
                    !empty($c['addedDate']) ? substr((string)$c['addedDate'], 0, 10) : $today,
                    !empty($c['lastAuditDate']) ? substr((string)$c['lastAuditDate'], 0, 10) : null,
                    $auditStatus,
                    $now,
                    $now,
                ]);
                $touchedBookIds[$bookId] = true;
                $report['copies']['inserted']++;
            }

            // 3. Readers
            $chkReader = $pdo->prepare('SELECT id FROM readers WHERE id = ? OR UPPER(ticket_number) = ? LIMIT 1');
            $chkReaderEmail = $pdo->prepare('SELECT id FROM readers WHERE LOWER(email) = ? LIMIT 1');
            $insReader = $pdo->prepare(
                "INSERT INTO readers
                 (id, ticket_number, first_name, last_name, father_name, category, role, access_role,
                  department, specialty, course_year, position, phone, email, password_hash,
                  max_book_limit, status, registered_date, notes, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 'reader', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
            );
            foreach ($readers as $r) {
                $id = Security::sanitizeString((string)($r['id'] ?? ''));
                $ticket = strtoupper(Security::sanitizeString((string)($r['ticketNumber'] ?? '')));
                $email = strtolower(Security::sanitizeString((string)($r['email'] ?? '')));
                if ($id === '' || $ticket === '') {
                    $report['readers']['skipped']++;
                    continue;
                }
                $chkReader->execute([$id, $ticket]);
                if ($chkReader->fetch()) {
                    $report['readers']['skipped']++;
                    continue;
                }
                if ($email !== '') {
                    $chkReaderEmail->execute([$email]);
                    if ($chkReaderEmail->fetch()) {
                        $email = '';
                        $report['warnings'][] = "Oxucu ({$ticket}) e-poçtu təkrarlandığı üçün boş saxlanıldı.";
                    }
                }
                $cat = in_array($r['category'] ?? '', ['Tələbə', 'Müəllim', 'Əməkdaş'], true) ? $r['category'] : 'Tələbə';
                $role = $cat === 'Müəllim' ? 'teacher' : ($cat === 'Əməkdaş' ? 'staff' : 'student');
                $rawPwd = (string)($r['password'] ?? '');
                $pwdHash = null;
                if ($rawPwd !== '') {
                    $pwdHash = str_starts_with($rawPwd, '$2y$') || str_starts_with($rawPwd, '$argon2')
                        ? $rawPwd
                        : password_hash($rawPwd, PASSWORD_DEFAULT);
                }

                $insReader->execute([
                    $id,
                    $ticket,
                    Security::sanitizeString((string)($r['firstName'] ?? '')),
                    Security::sanitizeString((string)($r['lastName'] ?? '')),
                    !empty($r['fatherName']) ? Security::sanitizeString((string)$r['fatherName']) : null,
                    $cat,
                    $role,
                    Security::sanitizeString((string)($r['department'] ?? '')),
                    !empty($r['specialty']) ? Security::sanitizeString((string)$r['specialty']) : null,
                    !empty($r['courseYear']) ? Security::sanitizeString((string)$r['courseYear']) : null,
                    !empty($r['position']) ? Security::sanitizeString((string)$r['position']) : null,
                    Security::sanitizeString((string)($r['phone'] ?? '')),
                    $email !== '' ? $email : null,
                    $pwdHash,
                    max(1, (int)($r['maxBookLimit'] ?? ($cat === 'Müəllim' ? 10 : 5))),
                    Security::sanitizeString((string)($r['status'] ?? 'active')) ?: 'active',
                    !empty($r['registeredDate']) ? substr((string)$r['registeredDate'], 0, 10) : $today,
                    !empty($r['notes']) ? Security::sanitizeString((string)$r['notes']) : null,
                    $now,
                    $now,
                ]);
                $report['readers']['inserted']++;
            }

            // 4. Loans
            $chkLoan = $pdo->prepare('SELECT id FROM loans WHERE id = ? LIMIT 1');
            $chkCopyId = $pdo->prepare('SELECT id FROM book_copies WHERE id = ? LIMIT 1');
            $chkReaderId = $pdo->prepare('SELECT id FROM readers WHERE id = ? LIMIT 1');
            $insLoan = $pdo->prepare(
                "INSERT INTO loans
                 (id, reader_id, reader_name, reader_ticket, reader_role, reader_category,
                  specialty, course_year, position, reader_type_snapshot,
                  book_id, book_title, book_author, copy_id, inventory_number,
                  issue_date, due_date, return_date, status, condition_at_issue, condition_at_return, notes, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
            );
            foreach ($loans as $l) {
                $id = Security::sanitizeString((string)($l['id'] ?? ''));
                $readerId = Security::sanitizeString((string)($l['readerId'] ?? ''));
                $bookId = Security::sanitizeString((string)($l['bookId'] ?? ''));
                $copyId = Security::sanitizeString((string)($l['copyId'] ?? ''));
                if ($id === '' || $readerId === '' || $bookId === '' || $copyId === '') {
                    $report['loans']['skipped']++;
                    continue;
                }
                $chkLoan->execute([$id]);
                if ($chkLoan->fetch()) {
                    $report['loans']['skipped']++;
                    continue;
                }
                $chkReaderId->execute([$readerId]);
                $chkBook->execute([$bookId]);
                $chkCopyId->execute([$copyId]);
                if (!$chkReaderId->fetch() || !$chkBook->fetch() || !$chkCopyId->fetch()) {
                    $report['loans']['skipped']++;
                    $report['warnings'][] = "İstiqraz ({$id}) əlaqəli oxucu/kitab/nüsxə tapılmadığı üçün ötürüldü.";
                    continue;
                }

                $status = in_array($l['status'] ?? '', ['Aktiv', 'Qaytarılıb', 'Gecikib'], true) ? $l['status'] : 'Aktiv';
                $insLoan->execute([
                    $id,
                    $readerId,
                    Security::sanitizeString((string)($l['readerName'] ?? '')),
                    Security::sanitizeString((string)($l['readerTicket'] ?? '')),
                    $l['readerRole'] ?? null,
                    $l['readerCategory'] ?? null,
                    $l['specialty'] ?? null,
                    $l['courseYear'] ?? null,
                    $l['position'] ?? null,
                    $l['readerTypeSnapshot'] ?? null,
                    $bookId,
                    Security::sanitizeString((string)($l['bookTitle'] ?? '')),
                    Security::sanitizeString((string)($l['bookAuthor'] ?? '')),
                    $copyId,
                    Security::sanitizeString((string)($l['inventoryNumber'] ?? '')),
                    !empty($l['issueDate']) ? substr((string)$l['issueDate'], 0, 10) : $today,
                    !empty($l['dueDate']) ? substr((string)$l['dueDate'], 0, 10) : $today,
                    !empty($l['returnDate']) ? substr((string)$l['returnDate'], 0, 10) : null,
                    $status,
                    Security::sanitizeString((string)($l['conditionAtIssue'] ?? 'Yaxşı')),
                    !empty($l['conditionAtReturn']) ? Security::sanitizeString((string)$l['conditionAtReturn']) : null,
                    !empty($l['notes']) ? Security::sanitizeString((string)$l['notes']) : null,
                    $now,
                    $now,
                ]);
                $report['loans']['inserted']++;
            }

            // 5. Reservations
            $chkRes = $pdo->prepare('SELECT id FROM reservations WHERE id = ? LIMIT 1');
            $insRes = $pdo->prepare(
                "INSERT INTO reservations
                 (id, reader_id, reader_name, reader_ticket, book_id, book_title, book_author,
                  reserved_date, queue_position, status, assigned_copy_id, assigned_inventory_number, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
            );
            foreach ($reservations as $res) {
                $id = Security::sanitizeString((string)($res['id'] ?? ''));
                $readerId = Security::sanitizeString((string)($res['readerId'] ?? ''));
                $bookId = Security::sanitizeString((string)($res['bookId'] ?? ''));
                if ($id === '' || $readerId === '' || $bookId === '') {
                    $report['reservations']['skipped']++;
                    continue;
                }
                $chkRes->execute([$id]);
                if ($chkRes->fetch()) {
                    $report['reservations']['skipped']++;
                    continue;
                }
                $chkReaderId->execute([$readerId]);
                $chkBook->execute([$bookId]);
                if (!$chkReaderId->fetch() || !$chkBook->fetch()) {
                    $report['reservations']['skipped']++;
                    continue;
                }
                $status = in_array($res['status'] ?? '', ['Gözləyir', 'Nüsxə ayrıldı', 'Ləğv edildi', 'Tamamlandı'], true)
                    ? $res['status']
                    : 'Gözləyir';
                $assignedCopyId = !empty($res['assignedCopyId']) ? Security::sanitizeString((string)$res['assignedCopyId']) : null;
                if ($assignedCopyId !== null) {
                    $chkCopyId->execute([$assignedCopyId]);
                    if (!$chkCopyId->fetch()) {
                        $assignedCopyId = null;
                    }
                }
                $insRes->execute([
                    $id,
                    $readerId,
                    Security::sanitizeString((string)($res['readerName'] ?? '')),
                    Security::sanitizeString((string)($res['readerTicket'] ?? '')),
                    $bookId,
                    Security::sanitizeString((string)($res['bookTitle'] ?? '')),
                    Security::sanitizeString((string)($res['bookAuthor'] ?? '')),
                    !empty($res['reservedDate']) ? substr((string)$res['reservedDate'], 0, 10) : $today,
                    max(1, (int)($res['queuePosition'] ?? 1)),
                    $status,
                    $assignedCopyId,
                    !empty($res['assignedInventoryNumber']) ? Security::sanitizeString((string)$res['assignedInventoryNumber']) : null,
                    $now,
                    $now,
                ]);
                $report['reservations']['inserted']++;
            }

            // 6. Digital Resources (metadata + external links)
            $chkDig = $pdo->prepare('SELECT id FROM digital_resources WHERE id = ? LIMIT 1');
            $insDig = $pdo->prepare(
                "INSERT INTO digital_resources
                 (id, title, author, category, format, file_format, file_size, file_size_bytes,
                  file_url, file_name, original_file_name, storage_path, is_external, description,
                  upload_date, download_count, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, '', ?, ?, ?, ?, ?, ?)"
            );
            foreach ($digitalResources as $d) {
                $id = Security::sanitizeString((string)($d['id'] ?? ''));
                $title = Security::sanitizeString((string)($d['title'] ?? ''));
                if ($id === '' || $title === '') {
                    $report['digitalResources']['skipped']++;
                    continue;
                }
                $chkDig->execute([$id]);
                if ($chkDig->fetch()) {
                    $report['digitalResources']['skipped']++;
                    continue;
                }
                $url = Security::sanitizeString((string)($d['fileUrl'] ?? ''));
                if (str_starts_with(strtolower($url), 'data:')) {
                    $url = '';
                }
                $fmt = strtoupper(Security::sanitizeString((string)($d['fileFormat'] ?? ($d['format'] ?? 'PDF')))) ?: 'PDF';
                $fname = Security::sanitizeString((string)($d['originalFileName'] ?? ($d['fileName'] ?? '')));
                $insDig->execute([
                    $id,
                    $title,
                    Security::sanitizeString((string)($d['author'] ?? 'Müəllif göstərilməyib')),
                    Security::sanitizeString((string)($d['category'] ?? 'Digər')),
                    $fmt,
                    $fmt,
                    Security::sanitizeString((string)($d['fileSize'] ?? '0 KB')),
                    $url,
                    $fname,
                    $fname,
                    $url !== '' ? 1 : 0,
                    !empty($d['description']) ? Security::sanitizeString((string)$d['description']) : null,
                    !empty($d['uploadDate']) ? substr((string)$d['uploadDate'], 0, 10) : $today,
                    max(0, (int)($d['downloadCount'] ?? ($d['downloadsCount'] ?? 0))),
                    $now,
                    $now,
                ]);
                $report['digitalResources']['inserted']++;
            }

            // 7. Sync logs
            $chkSync = $pdo->prepare('SELECT id FROM sync_logs WHERE id = ? LIMIT 1');
            $insSync = $pdo->prepare(
                "INSERT INTO sync_logs (id, action_type, entity_title, status, synced_at, created_at)
                 VALUES (?, ?, ?, ?, ?, ?)"
            );
            foreach ($syncLogs as $sl) {
                $id = Security::sanitizeString((string)($sl['id'] ?? ''));
                if ($id === '') {
                    $report['syncLogs']['skipped']++;
                    continue;
                }
                $chkSync->execute([$id]);
                if ($chkSync->fetch()) {
                    $report['syncLogs']['skipped']++;
                    continue;
                }
                $status = in_array($sl['status'] ?? '', ['Uğurlu', 'Gözləyir', 'Xəta'], true) ? $sl['status'] : 'Uğurlu';
                $insSync->execute([
                    $id,
                    Security::sanitizeString((string)($sl['actionType'] ?? 'Miqrasiya')),
                    Security::sanitizeString((string)($sl['entityTitle'] ?? '')),
                    $status,
                    $now,
                    $now,
                ]);
                $report['syncLogs']['inserted']++;
            }

            // Recalculate copy counts for all touched books
            foreach (array_keys($touchedBookIds) as $bookId) {
                BookModel::recalculateCounts((string)$bookId);
            }

            ActivityService::log(
                $actor,
                'migration.import',
                'system',
                null,
                'LocalStorage / JSON məlumatlarının MySQL bazasına miqrasiyası',
                $report
            );

            $pdo->commit();
            return $report;
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw new RuntimeException('Miqrasiya zamanı xəta baş verdi: ' . $e->getMessage(), 500, $e);
        }
    }
}
