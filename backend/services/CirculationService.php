<?php
declare(strict_types=1);

namespace App\Services;

use App\Config\Database;
use App\Helpers\Security;
use App\Models\BookModel;
use App\Models\LoanModel;
use App\Models\ReaderModel;
use App\Models\ReservationModel;
use RuntimeException;

class CirculationService
{
    public static function createReader(array $input, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $firstName = Security::sanitizeString($input['firstName'] ?? '');
        $lastName = Security::sanitizeString($input['lastName'] ?? '');
        $fatherName = Security::sanitizeString($input['fatherName'] ?? '');
        $category = $input['category'] ?? 'Tələbə';
        if (!in_array($category, ['Tələbə', 'Müəllim', 'Əməkdaş'], true)) {
            $category = 'Tələbə';
        }
        $role = $category === 'Müəllim' ? 'teacher' : ($category === 'Əməkdaş' ? 'staff' : 'student');
        $department = Security::sanitizeString($input['department'] ?? '');
        $specialty = Security::sanitizeString($input['specialty'] ?? '');
        $courseYear = Security::sanitizeString($input['courseYear'] ?? '');
        $position = Security::sanitizeString($input['position'] ?? '');
        $phone = Security::sanitizeString($input['phone'] ?? '');
        $email = strtolower(Security::sanitizeString($input['email'] ?? ''));
        $maxBookLimit = max(1, min(50, (int)($input['maxBookLimit'] ?? ($category === 'Müəllim' ? 10 : 5))));
        $status = Security::sanitizeString($input['status'] ?? 'active') ?: 'active';
        $notes = Security::sanitizeString($input['notes'] ?? '');
        $rawPass = (string)($input['password'] ?? '');

        $pdo->beginTransaction();
        try {
            if ($email !== '') {
                $dupEmail = $pdo->prepare('SELECT id FROM readers WHERE LOWER(email) = ? LIMIT 1');
                $dupEmail->execute([$email]);
                if ($dupEmail->fetch()) {
                    throw new RuntimeException('Bu e-poçt ünvanı ilə artıq oxucu mövcuddur.', 409);
                }
            }

            $ticket = strtoupper(Security::sanitizeString($input['ticketNumber'] ?? ''));
            if ($ticket === '') {
                $ticket = ReaderModel::generateNextTicketNumber();
            } else {
                $dupTicket = $pdo->prepare('SELECT id FROM readers WHERE UPPER(ticket_number) = ? LIMIT 1');
                $dupTicket->execute([$ticket]);
                if ($dupTicket->fetch()) {
                    $ticket = ReaderModel::generateNextTicketNumber();
                }
            }

            $readerId = !empty($input['id']) ? Security::sanitizeString((string)$input['id']) : Security::generateId('r');
            $passwordHash = $rawPass !== '' ? password_hash($rawPass, PASSWORD_DEFAULT) : null;
            $now = Security::utcNow();
            $today = Security::bakuToday();

            $stmt = $pdo->prepare(
                "INSERT INTO readers
                 (id, ticket_number, first_name, last_name, father_name, category, role, access_role,
                  department, specialty, course_year, position, phone, email, password_hash,
                  max_book_limit, status, registered_date, notes, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 'reader', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
            );
            $stmt->execute([
                $readerId,
                $ticket,
                $firstName,
                $lastName,
                $fatherName !== '' ? $fatherName : null,
                $category,
                $role,
                $department,
                $specialty !== '' ? $specialty : null,
                $courseYear !== '' ? $courseYear : null,
                $position !== '' ? $position : null,
                $phone,
                $email !== '' ? $email : null,
                $passwordHash,
                $maxBookLimit,
                $status,
                $today,
                $notes !== '' ? $notes : null,
                $now,
                $now,
            ]);

            ActivityService::log(
                $actor,
                'reader.create',
                'reader',
                $readerId,
                "{$firstName} {$lastName} ({$ticket})",
                ['ticketNumber' => $ticket],
                'Yeni oxucu'
            );

            $pdo->commit();
            return ReaderModel::findById($readerId);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function updateReader(string $id, array $input, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('SELECT * FROM readers WHERE id = ? FOR UPDATE');
            $stmt->execute([$id]);
            $existing = $stmt->fetch();
            if (!$existing) {
                throw new RuntimeException('Oxucu tapılmadı.', 404);
            }

            $firstName = array_key_exists('firstName', $input) ? Security::sanitizeString((string)$input['firstName']) : $existing['first_name'];
            $lastName = array_key_exists('lastName', $input) ? Security::sanitizeString((string)$input['lastName']) : $existing['last_name'];
            $fatherName = array_key_exists('fatherName', $input) ? Security::sanitizeString((string)$input['fatherName']) : ($existing['father_name'] ?? '');
            $category = array_key_exists('category', $input) ? (string)$input['category'] : $existing['category'];
            if (!in_array($category, ['Tələbə', 'Müəllim', 'Əməkdaş'], true)) {
                $category = $existing['category'];
            }
            $role = $category === 'Müəllim' ? 'teacher' : ($category === 'Əməkdaş' ? 'staff' : 'student');
            $department = array_key_exists('department', $input) ? Security::sanitizeString((string)$input['department']) : $existing['department'];
            $specialty = array_key_exists('specialty', $input) ? Security::sanitizeString((string)$input['specialty']) : ($existing['specialty'] ?? '');
            $courseYear = array_key_exists('courseYear', $input) ? Security::sanitizeString((string)$input['courseYear']) : ($existing['course_year'] ?? '');
            $position = array_key_exists('position', $input) ? Security::sanitizeString((string)$input['position']) : ($existing['position'] ?? '');
            $phone = array_key_exists('phone', $input) ? Security::sanitizeString((string)$input['phone']) : $existing['phone'];
            $email = array_key_exists('email', $input) ? strtolower(Security::sanitizeString((string)$input['email'])) : ($existing['email'] ?? '');
            $ticket = array_key_exists('ticketNumber', $input) ? strtoupper(Security::sanitizeString((string)$input['ticketNumber'])) : $existing['ticket_number'];
            $maxLimit = array_key_exists('maxBookLimit', $input) ? max(1, min(50, (int)$input['maxBookLimit'])) : (int)$existing['max_book_limit'];
            $status = array_key_exists('status', $input) ? Security::sanitizeString((string)$input['status']) : $existing['status'];
            $notes = array_key_exists('notes', $input) ? Security::sanitizeString((string)$input['notes']) : ($existing['notes'] ?? '');

            if ($email !== '' && $email !== strtolower((string)($existing['email'] ?? ''))) {
                $dupEmail = $pdo->prepare('SELECT id FROM readers WHERE LOWER(email) = ? AND id <> ? LIMIT 1');
                $dupEmail->execute([$email, $id]);
                if ($dupEmail->fetch()) {
                    throw new RuntimeException('Bu e-poçt ünvanı artıq başqa oxucuya aiddir.', 409);
                }
            }

            if ($ticket !== $existing['ticket_number']) {
                $dupTicket = $pdo->prepare('SELECT id FROM readers WHERE UPPER(ticket_number) = ? AND id <> ? LIMIT 1');
                $dupTicket->execute([$ticket, $id]);
                if ($dupTicket->fetch()) {
                    throw new RuntimeException('Bu oxucu bilet nömrəsi artıq istifadə olunur.', 409);
                }
            }

            $passwordSql = '';
            $params = [
                $ticket,
                $firstName,
                $lastName,
                $fatherName !== '' ? $fatherName : null,
                $category,
                $role,
                $department,
                $specialty !== '' ? $specialty : null,
                $courseYear !== '' ? $courseYear : null,
                $position !== '' ? $position : null,
                $phone,
                $email !== '' ? $email : null,
                $maxLimit,
                $status,
                $notes !== '' ? $notes : null,
            ];

            if (!empty($input['password'])) {
                $passwordSql = ', password_hash = ?';
                $params[] = password_hash((string)$input['password'], PASSWORD_DEFAULT);
            }

            $params[] = Security::utcNow();
            $params[] = $id;

            $upd = $pdo->prepare(
                "UPDATE readers
                 SET ticket_number = ?, first_name = ?, last_name = ?, father_name = ?, category = ?, role = ?,
                     department = ?, specialty = ?, course_year = ?, position = ?, phone = ?, email = ?,
                     max_book_limit = ?, status = ?, notes = ?{$passwordSql}, updated_at = ?
                 WHERE id = ?"
            );
            $upd->execute($params);

            ActivityService::log($actor, 'reader.update', 'reader', $id, "{$firstName} {$lastName} ({$status})");
            $pdo->commit();
            return ReaderModel::findById($id);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function deleteReader(string $id, ?array $actor = null): void
    {
        $pdo = Database::getConnection();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('SELECT * FROM readers WHERE id = ? FOR UPDATE');
            $stmt->execute([$id]);
            $reader = $stmt->fetch();
            if (!$reader) {
                throw new RuntimeException('Oxucu tapılmadı.', 404);
            }

            $activeLoans = $pdo->prepare(
                "SELECT COUNT(*) AS cnt FROM loans WHERE reader_id = ? AND status IN ('Aktiv', 'Gecikib')"
            );
            $activeLoans->execute([$id]);
            if ((int)($activeLoans->fetch()['cnt'] ?? 0) > 0) {
                throw new RuntimeException('Bu oxucunun qaytarılmamış kitabları var. Silməzdən əvvəl kitablar təhvil alınmalıdır.', 409);
            }

            $histLoans = $pdo->prepare('SELECT COUNT(*) AS cnt FROM loans WHERE reader_id = ?');
            $histLoans->execute([$id]);
            if ((int)($histLoans->fetch()['cnt'] ?? 0) > 0) {
                throw new RuntimeException('Bu oxucunun dövriyyə tarixçəsi mövcuddur. Silmək əvəzinə statusunu "Bloklanıb" edin.', 409);
            }

            $pdo->prepare('DELETE FROM readers WHERE id = ?')->execute([$id]);
            ActivityService::log($actor, 'reader.delete', 'reader', $id, "{$reader['first_name']} {$reader['last_name']}");
            $pdo->commit();
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function issueBook(array $input, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $readerId = Security::sanitizeString($input['readerId'] ?? '');
        $copyId = Security::sanitizeString($input['copyId'] ?? '');
        $notes = Security::sanitizeString($input['notes'] ?? '');

        $pdo->beginTransaction();
        try {
            // 1. Lock and verify reader
            $rStmt = $pdo->prepare('SELECT * FROM readers WHERE id = ? FOR UPDATE');
            $rStmt->execute([$readerId]);
            $reader = $rStmt->fetch();
            if (!$reader) {
                throw new RuntimeException('Oxucu tapılmadı.', 404);
            }

            if (in_array($reader['status'], ['blocked', 'Bloklanıb'], true)) {
                throw new RuntimeException('Bloklanmış oxucuya kitab verilə bilməz.', 403);
            }
            if (in_array($reader['status'], ['pending', 'Təsdiq gözləyir'], true)) {
                throw new RuntimeException('Bu oxucu hələ təsdiqlənməyib. Əvvəlcə oxucunu təsdiqləyin.', 403);
            }

            // Check active loans limit
            $limitStmt = $pdo->prepare(
                "SELECT COUNT(*) AS cnt FROM loans WHERE reader_id = ? AND status IN ('Aktiv', 'Gecikib')"
            );
            $limitStmt->execute([$readerId]);
            $activeCount = (int)($limitStmt->fetch()['cnt'] ?? 0);
            if ($activeCount >= (int)$reader['max_book_limit']) {
                throw new RuntimeException('Oxucu icazə verilən maksimal kitab limitinə çatıb.', 409);
            }

            // 2. Lock and verify copy availability
            $cStmt = $pdo->prepare('SELECT * FROM book_copies WHERE id = ? FOR UPDATE');
            $cStmt->execute([$copyId]);
            $copy = $cStmt->fetch();
            if (!$copy) {
                throw new RuntimeException('Nüsxə tapılmadı.', 404);
            }
            if ($copy['status'] !== 'Fondda') {
                throw new RuntimeException('Bu nüsxə hazırda rəfdə deyil (artıq verilib və ya silinib).', 409);
            }

            // 3. Double-check no duplicate active loan exists for this copy
            $dupLoan = $pdo->prepare(
                "SELECT id FROM loans WHERE copy_id = ? AND status IN ('Aktiv', 'Gecikib') LIMIT 1 FOR UPDATE"
            );
            $dupLoan->execute([$copyId]);
            if ($dupLoan->fetch()) {
                throw new RuntimeException('Bu fiziki nüsxə üzrə artıq aktiv istiqraz mövcuddur.', 409);
            }

            // 4. Check reservation conflict for this copy
            $resStmt = $pdo->prepare(
                "SELECT * FROM reservations WHERE assigned_copy_id = ? AND status = 'Nüsxə ayrıldı' LIMIT 1 FOR UPDATE"
            );
            $resStmt->execute([$copyId]);
            $assignedRes = $resStmt->fetch();
            if ($assignedRes && $assignedRes['reader_id'] !== $readerId) {
                throw new RuntimeException(
                    "Bu nüsxə başqa oxucunun ({$assignedRes['reader_name']}) rezervasiyası üçün ayrılıb.",
                    409
                );
            }

            $today = Security::bakuToday();
            $dueDate = Security::sanitizeString($input['customDueDate'] ?? '');
            if ($dueDate === '') {
                $days = max(1, (int)($input['dueDays'] ?? 14));
                $dueDate = (new \DateTimeImmutable($today, new \DateTimeZone('Asia/Baku')))
                    ->modify("+{$days} days")
                    ->format('Y-m-d');
            }

            // Reader academic/staff snapshot
            $readerType = ($input['readerType'] ?? $reader['category']) === 'Müəllim' ? 'Müəllim' : 'Tələbə';
            $readerRole = $readerType === 'Müəllim' ? 'teacher' : 'student';
            $specialty = $readerType === 'Tələbə'
                ? Security::sanitizeString($input['specialty'] ?? ($reader['specialty'] ?? ''))
                : '';
            $courseYear = $readerType === 'Tələbə'
                ? Security::sanitizeString($input['courseYear'] ?? ($reader['course_year'] ?? ''))
                : '';
            $position = $readerType === 'Müəllim'
                ? Security::sanitizeString($input['position'] ?? ($reader['position'] ?? ''))
                : '';

            $readerTypeSnapshot = $readerType === 'Müəllim'
                ? 'Müəllim' . ($position !== '' ? " • {$position}" : '')
                : 'Tələbə' . ($specialty !== '' ? " • {$specialty}" : '') . ($courseYear !== '' ? " ({$courseYear})" : '');

            $now = Security::utcNow();

            // Update reader profile details for future visits
            $pdo->prepare(
                "UPDATE readers
                 SET category = ?, role = ?, specialty = ?, course_year = ?, position = ?, updated_at = ?
                 WHERE id = ?"
            )->execute([
                $readerType,
                $readerRole,
                $specialty !== '' ? $specialty : $reader['specialty'],
                $courseYear !== '' ? $courseYear : $reader['course_year'],
                $position !== '' ? $position : $reader['position'],
                $now,
                $readerId,
            ]);

            // 5. Create Loan
            $loanId = Security::generateId('loan');
            $readerFullName = trim($reader['first_name'] . ' ' . $reader['last_name']);
            $lStmt = $pdo->prepare(
                "INSERT INTO loans
                 (id, reader_id, reader_name, reader_ticket, reader_role, reader_category,
                  specialty, course_year, position, reader_type_snapshot,
                  book_id, book_title, book_author, copy_id, inventory_number,
                  issue_date, due_date, status, condition_at_issue, notes, issued_by, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Aktiv', ?, ?, ?, ?, ?)"
            );
            $lStmt->execute([
                $loanId,
                $readerId,
                $readerFullName,
                $reader['ticket_number'],
                $readerRole,
                $readerType,
                $specialty !== '' ? $specialty : null,
                $courseYear !== '' ? $courseYear : null,
                $position !== '' ? $position : null,
                $readerTypeSnapshot,
                $copy['book_id'],
                $copy['book_title'],
                $copy['book_author'],
                $copyId,
                $copy['inventory_number'],
                $today,
                $dueDate,
                $copy['condition'],
                $notes !== '' ? $notes : null,
                $actor['id'] ?? null,
                $now,
                $now,
            ]);

            // 6. Update copy status and book counts
            $pdo->prepare("UPDATE book_copies SET status = 'Oxucuda', updated_at = ? WHERE id = ?")
                ->execute([$now, $copyId]);
            BookModel::recalculateCounts($copy['book_id']);

            // 7. Complete reservation if applicable
            if ($assignedRes) {
                $pdo->prepare("UPDATE reservations SET status = 'Tamamlandı', updated_at = ? WHERE id = ?")
                    ->execute([$now, $assignedRes['id']]);
            }

            // 8. Activity log
            ActivityService::log(
                $actor,
                'loan.issue',
                'loan',
                $loanId,
                "{$copy['book_title']} ({$copy['inventory_number']}) → {$readerFullName}",
                ['readerId' => $readerId, 'copyId' => $copyId],
                'Kitab verilməsi'
            );

            $pdo->commit();
            return LoanModel::findById($loanId);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function returnBook(array $input, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $loanId = Security::sanitizeString($input['loanId'] ?? '');
        $conditionAtReturn = $input['conditionAtReturn'] ?? 'Əla';
        $notes = Security::sanitizeString($input['notes'] ?? '');

        $pdo->beginTransaction();
        try {
            $lStmt = $pdo->prepare('SELECT * FROM loans WHERE id = ? FOR UPDATE');
            $lStmt->execute([$loanId]);
            $loan = $lStmt->fetch();
            if (!$loan) {
                throw new RuntimeException('İstiqraz qeydi tapılmadı.', 404);
            }
            if ($loan['status'] === 'Qaytarılıb') {
                throw new RuntimeException('Bu kitab artıq fonda qaytarılıb.', 409);
            }

            $today = Security::bakuToday();
            $now = Security::utcNow();
            $finalNotes = $notes !== '' ? $notes : ($loan['notes'] ?? null);

            $pdo->prepare(
                "UPDATE loans
                 SET return_date = ?, status = 'Qaytarılıb', condition_at_return = ?,
                     notes = ?, returned_by = ?, updated_at = ?
                 WHERE id = ?"
            )->execute([
                $today,
                $conditionAtReturn,
                $finalNotes,
                $actor['id'] ?? null,
                $now,
                $loanId,
            ]);

            // Lock copy and restore to Fondda with updated condition
            $cStmt = $pdo->prepare('SELECT * FROM book_copies WHERE id = ? FOR UPDATE');
            $cStmt->execute([$loan['copy_id']]);
            $copy = $cStmt->fetch();
            if ($copy) {
                $pdo->prepare(
                    "UPDATE book_copies SET status = 'Fondda', `condition` = ?, updated_at = ? WHERE id = ?"
                )->execute([$conditionAtReturn, $now, $copy['id']]);
                BookModel::recalculateCounts($copy['book_id']);
            }

            ActivityService::log(
                $actor,
                'loan.return',
                'loan',
                $loanId,
                "{$loan['book_title']} ({$loan['inventory_number']}) ← {$loan['reader_name']}",
                ['conditionAtReturn' => $conditionAtReturn],
                'Kitab qaytarılması'
            );

            $pdo->commit();
            return LoanModel::findById($loanId);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function createReservation(array $input, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $readerId = Security::sanitizeString($input['readerId'] ?? '');
        $bookId = Security::sanitizeString($input['bookId'] ?? '');

        $pdo->beginTransaction();
        try {
            $rStmt = $pdo->prepare('SELECT * FROM readers WHERE id = ? FOR UPDATE');
            $rStmt->execute([$readerId]);
            $reader = $rStmt->fetch();
            if (!$reader) {
                throw new RuntimeException('Oxucu tapılmadı.', 404);
            }

            $bStmt = $pdo->prepare('SELECT * FROM books WHERE id = ? FOR UPDATE');
            $bStmt->execute([$bookId]);
            $book = $bStmt->fetch();
            if (!$book) {
                throw new RuntimeException('Kitab tapılmadı.', 404);
            }

            // Prevent duplicate active reservation by same reader for same book
            $dupStmt = $pdo->prepare(
                "SELECT id FROM reservations
                 WHERE reader_id = ? AND book_id = ? AND status IN ('Gözləyir', 'Nüsxə ayrıldı')
                 LIMIT 1"
            );
            $dupStmt->execute([$readerId, $bookId]);
            if ($dupStmt->fetch()) {
                throw new RuntimeException('Bu oxucunun seçilmiş kitab üzrə artıq aktiv rezervasiyası var.', 409);
            }

            $qStmt = $pdo->prepare(
                "SELECT COALESCE(MAX(queue_position), 0) AS max_pos
                 FROM reservations
                 WHERE book_id = ? AND status IN ('Gözləyir', 'Nüsxə ayrıldı')"
            );
            $qStmt->execute([$bookId]);
            $queuePos = (int)($qStmt->fetch()['max_pos'] ?? 0) + 1;

            $resId = Security::generateId('res');
            $today = Security::bakuToday();
            $now = Security::utcNow();
            $readerName = trim($reader['first_name'] . ' ' . $reader['last_name']);

            $ins = $pdo->prepare(
                "INSERT INTO reservations
                 (id, reader_id, reader_name, reader_ticket, book_id, book_title, book_author,
                  reserved_date, queue_position, status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Gözləyir', ?, ?)"
            );
            $ins->execute([
                $resId,
                $readerId,
                $readerName,
                $reader['ticket_number'],
                $bookId,
                $book['title'],
                $book['author'],
                $today,
                $queuePos,
                $now,
                $now,
            ]);

            ActivityService::log(
                $actor,
                'reservation.create',
                'reservation',
                $resId,
                "{$book['title']} — {$readerName}"
            );

            $pdo->commit();
            return ReservationModel::findById($resId);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function updateReservationStatus(string $id, array $input, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $status = (string)($input['status'] ?? '');
        $copyId = isset($input['copyId']) ? Security::sanitizeString((string)$input['copyId']) : null;
        $invNumber = isset($input['inventoryNumber']) ? Security::sanitizeString((string)$input['inventoryNumber']) : null;

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('SELECT * FROM reservations WHERE id = ? FOR UPDATE');
            $stmt->execute([$id]);
            $res = $stmt->fetch();
            if (!$res) {
                throw new RuntimeException('Rezervasiya tapılmadı.', 404);
            }

            if ($status === 'Nüsxə ayrıldı') {
                // Find or lock requested copy (or first available copy for this book)
                if ($copyId) {
                    $cStmt = $pdo->prepare('SELECT * FROM book_copies WHERE id = ? FOR UPDATE');
                    $cStmt->execute([$copyId]);
                    $copy = $cStmt->fetch();
                } else {
                    $cStmt = $pdo->prepare(
                        "SELECT c.*
                         FROM book_copies c
                         LEFT JOIN reservations r ON r.assigned_copy_id = c.id AND r.status = 'Nüsxə ayrıldı' AND r.id <> ?
                         WHERE c.book_id = ? AND c.status = 'Fondda' AND r.id IS NULL
                         ORDER BY c.inventory_number ASC
                         LIMIT 1
                         FOR UPDATE"
                    );
                    $cStmt->execute([$id, $res['book_id']]);
                    $copy = $cStmt->fetch();
                }

                if (!$copy || $copy['status'] !== 'Fondda') {
                    throw new RuntimeException('Təxsis etmək üçün fondda uyğun boş nüsxə tapılmadı.', 409);
                }

                // Prevent conflicting allocation to two reservations simultaneously
                $conflict = $pdo->prepare(
                    "SELECT id FROM reservations
                     WHERE assigned_copy_id = ? AND status = 'Nüsxə ayrıldı' AND id <> ?
                     LIMIT 1 FOR UPDATE"
                );
                $conflict->execute([$copy['id'], $id]);
                if ($conflict->fetch()) {
                    throw new RuntimeException('Bu nüsxə artıq başqa rezervasiyaya ayrılıb.', 409);
                }

                $copyId = $copy['id'];
                $invNumber = $copy['inventory_number'];
            } elseif ($status === 'Ləğv edildi') {
                $copyId = null;
                $invNumber = null;
            } else {
                $copyId = $copyId ?? $res['assigned_copy_id'];
                $invNumber = $invNumber ?? $res['assigned_inventory_number'];
            }

            $pdo->prepare(
                "UPDATE reservations
                 SET status = ?, assigned_copy_id = ?, assigned_inventory_number = ?, updated_at = ?
                 WHERE id = ?"
            )->execute([
                $status,
                $copyId,
                $invNumber,
                Security::utcNow(),
                $id,
            ]);

            ActivityService::log(
                $actor,
                'reservation.status',
                'reservation',
                $id,
                "{$res['book_title']} → {$status}"
            );

            $pdo->commit();
            return ReservationModel::findById($id);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }
}
