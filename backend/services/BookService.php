<?php
declare(strict_types=1);

namespace App\Services;

use App\Config\Database;
use App\Helpers\Security;
use App\Models\BookModel;
use App\Models\CopyModel;
use RuntimeException;

class BookService
{
    public static function createBookWithCopies(array $input, ?array $actor = null): array
    {
        $pdo = Database::getConnection();

        $title = Security::sanitizeString($input['title'] ?? '');
        $author = Security::sanitizeString($input['author'] ?? '');
        $isbn = Security::sanitizeString($input['isbn'] ?? '');
        $udk = Security::sanitizeString($input['udk'] ?? '');
        $category = Security::sanitizeString($input['category'] ?? 'Ümumi') ?: 'Ümumi';
        $publisher = Security::sanitizeString($input['publisher'] ?? '');
        $year = Security::sanitizeString(isset($input['year']) ? (string)$input['year'] : '');
        $pages = isset($input['pages']) && $input['pages'] !== '' && $input['pages'] !== null
            ? max(1, (int)$input['pages'])
            : null;
        $language = Security::sanitizeString($input['language'] ?? 'Azərbaycan') ?: 'Azərbaycan';
        $initialShelf = Security::sanitizeString($input['initialShelf'] ?? 'Zal 1, Rəf A-1') ?: 'Zal 1, Rəf A-1';
        $description = Security::sanitizeString($input['description'] ?? '');

        $copiesCount = max(1, min(1000, (int)($input['initialCopiesCount'] ?? 1)));
        $prefix = Security::sanitizeString($input['inventoryPrefix'] ?? 'INV-') ?: 'INV-';
        $hasExplicitStart = isset($input['inventoryStartNumber']) && (int)$input['inventoryStartNumber'] > 0;

        $pdo->beginTransaction();
        try {
            $categoryId = self::resolveCategoryId($category);
            $bookId = !empty($input['id']) ? Security::sanitizeString((string)$input['id']) : Security::generateId('b');
            $now = Security::utcNow();
            $today = Security::bakuToday();

            $startNum = $hasExplicitStart
                ? (int)$input['inventoryStartNumber']
                : self::nextInventoryNumber($prefix);

            $bookStmt = $pdo->prepare(
                "INSERT INTO books
                 (id, title, author, isbn, udk, category_id, category, publisher, publication_year,
                  pages, language, copies_count, available_count, initial_shelf, description, is_archived, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)"
            );
            $bookStmt->execute([
                $bookId,
                $title,
                $author,
                $isbn !== '' ? $isbn : null,
                $udk !== '' ? $udk : null,
                $categoryId,
                $category,
                $publisher !== '' ? $publisher : null,
                $year !== '' ? $year : null,
                $pages,
                $language,
                $copiesCount,
                $copiesCount,
                $initialShelf,
                $description !== '' ? $description : null,
                $now,
                $now,
            ]);

            $checkInv = $pdo->prepare('SELECT id FROM book_copies WHERE UPPER(inventory_number) = ? LIMIT 1');
            $copyIns = $pdo->prepare(
                "INSERT INTO book_copies
                 (id, book_id, book_title, book_author, inventory_number, barcode, shelf_location,
                  `condition`, status, added_date, audit_status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, 'Əla', 'Fondda', ?, 'Gözləyir', ?, ?)"
            );

            $createdCopies = [];
            for ($i = 0; $i < $copiesCount; $i++) {
                $invNum = $prefix . str_pad((string)($startNum + $i), 4, '0', STR_PAD_LEFT);
                $checkInv->execute([strtoupper($invNum)]);
                if ($checkInv->fetch()) {
                    throw new RuntimeException(
                        "\"{$invNum}\" inventar nömrəsi artıq bazada mövcuddur. Başlanğıc nömrəni dəyişin.",
                        409
                    );
                }

                $copyId = Security::generateId('c');
                $copyIns->execute([
                    $copyId,
                    $bookId,
                    $title,
                    $author,
                    $invNum,
                    null,
                    $initialShelf,
                    $today,
                    $now,
                    $now,
                ]);
                $createdCopies[] = CopyModel::findById($copyId);
            }

            ActivityService::log(
                $actor,
                'book.create',
                'book',
                $bookId,
                "{$title} ({$copiesCount} nüsxə)",
                ['copiesCount' => $copiesCount],
                'Kitab əlavəsi'
            );

            $pdo->commit();
            return [
                'book' => BookModel::findById($bookId),
                'copies' => $createdCopies,
            ];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function updateBook(string $id, array $input, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('SELECT * FROM books WHERE id = ? FOR UPDATE');
            $stmt->execute([$id]);
            $existing = $stmt->fetch();
            if (!$existing) {
                throw new RuntimeException('Kitab tapılmadı.', 404);
            }

            $title = array_key_exists('title', $input) ? Security::sanitizeString((string)$input['title']) : $existing['title'];
            $author = array_key_exists('author', $input) ? Security::sanitizeString((string)$input['author']) : $existing['author'];
            $isbn = array_key_exists('isbn', $input) ? Security::sanitizeString((string)$input['isbn']) : ($existing['isbn'] ?? '');
            $udk = array_key_exists('udk', $input) ? Security::sanitizeString((string)$input['udk']) : ($existing['udk'] ?? '');
            $category = array_key_exists('category', $input) ? Security::sanitizeString((string)$input['category']) : $existing['category'];
            $publisher = array_key_exists('publisher', $input) ? Security::sanitizeString((string)$input['publisher']) : ($existing['publisher'] ?? '');
            $year = array_key_exists('year', $input) ? Security::sanitizeString((string)$input['year']) : ($existing['publication_year'] ?? '');
            $pages = array_key_exists('pages', $input)
                ? ($input['pages'] !== '' && $input['pages'] !== null ? max(1, (int)$input['pages']) : null)
                : $existing['pages'];
            $language = array_key_exists('language', $input) ? Security::sanitizeString((string)$input['language']) : $existing['language'];
            $initialShelf = array_key_exists('initialShelf', $input) ? Security::sanitizeString((string)$input['initialShelf']) : $existing['initial_shelf'];
            $description = array_key_exists('description', $input) ? Security::sanitizeString((string)$input['description']) : ($existing['description'] ?? '');
            $isArchived = array_key_exists('isArchived', $input) ? ((bool)$input['isArchived'] ? 1 : 0) : (int)$existing['is_archived'];

            $categoryId = self::resolveCategoryId($category);
            $now = Security::utcNow();

            $upd = $pdo->prepare(
                "UPDATE books
                 SET title = ?, author = ?, isbn = ?, udk = ?, category_id = ?, category = ?,
                     publisher = ?, publication_year = ?, pages = ?, language = ?,
                     initial_shelf = ?, description = ?, is_archived = ?, updated_at = ?
                 WHERE id = ?"
            );
            $upd->execute([
                $title,
                $author,
                $isbn !== '' ? $isbn : null,
                $udk !== '' ? $udk : null,
                $categoryId,
                $category,
                $publisher !== '' ? $publisher : null,
                $year !== '' ? $year : null,
                $pages,
                $language,
                $initialShelf,
                $description !== '' ? $description : null,
                $isArchived,
                $now,
                $id,
            ]);

            // Propagate title/author changes to physical copies, loans, and reservations
            if ($title !== $existing['title'] || $author !== $existing['author']) {
                $pdo->prepare('UPDATE book_copies SET book_title = ?, book_author = ?, updated_at = ? WHERE book_id = ?')
                    ->execute([$title, $author, $now, $id]);
                $pdo->prepare('UPDATE loans SET book_title = ?, book_author = ?, updated_at = ? WHERE book_id = ?')
                    ->execute([$title, $author, $now, $id]);
                $pdo->prepare('UPDATE reservations SET book_title = ?, book_author = ?, updated_at = ? WHERE book_id = ?')
                    ->execute([$title, $author, $now, $id]);
            }

            ActivityService::log($actor, 'book.update', 'book', $id, $title);
            $pdo->commit();
            return BookModel::findById($id);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function deleteOrArchiveBook(string $id, bool $archiveOnly = false, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('SELECT * FROM books WHERE id = ? FOR UPDATE');
            $stmt->execute([$id]);
            $book = $stmt->fetch();
            if (!$book) {
                throw new RuntimeException('Kitab tapılmadı.', 404);
            }

            // Never delete a book with active loans
            $activeStmt = $pdo->prepare(
                "SELECT COUNT(*) AS cnt FROM loans WHERE book_id = ? AND status IN ('Aktiv', 'Gecikib')"
            );
            $activeStmt->execute([$id]);
            $activeCount = (int)($activeStmt->fetch()['cnt'] ?? 0);
            if ($activeCount > 0) {
                throw new RuntimeException(
                    "Bu kitabın hazırda oxucuda olan {$activeCount} aktiv istiqrazı var. Əvvəlcə kitablar geri qaytarılmalıdır.",
                    409
                );
            }

            // Check historical loans
            $histStmt = $pdo->prepare('SELECT COUNT(*) AS cnt FROM loans WHERE book_id = ?');
            $histStmt->execute([$id]);
            $histCount = (int)($histStmt->fetch()['cnt'] ?? 0);

            if ($archiveOnly || $histCount > 0) {
                $pdo->prepare('UPDATE books SET is_archived = 1, updated_at = ? WHERE id = ?')
                    ->execute([Security::utcNow(), $id]);
                ActivityService::log($actor, 'book.archive', 'book', $id, $book['title']);
                $pdo->commit();
                return ['archived' => true, 'deleted' => false];
            }

            $pdo->prepare('DELETE FROM books WHERE id = ?')->execute([$id]);
            ActivityService::log($actor, 'book.delete', 'book', $id, $book['title']);
            $pdo->commit();
            return ['archived' => false, 'deleted' => true];
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function createCopy(array $input, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $bookId = Security::sanitizeString($input['bookId'] ?? '');
        $inventoryNumber = strtoupper(Security::sanitizeString($input['inventoryNumber'] ?? ''));
        $barcode = Security::sanitizeString($input['barcode'] ?? '');
        $shelfLocation = Security::sanitizeString($input['shelfLocation'] ?? '');
        $condition = $input['condition'] ?? 'Əla';
        $status = $input['status'] ?? 'Fondda';

        $pdo->beginTransaction();
        try {
            $bookStmt = $pdo->prepare('SELECT * FROM books WHERE id = ? FOR UPDATE');
            $bookStmt->execute([$bookId]);
            $book = $bookStmt->fetch();
            if (!$book) {
                throw new RuntimeException('Aid olduğu kitab tapılmadı.', 404);
            }

            if ($inventoryNumber === '') {
                $nextNum = self::nextInventoryNumber('INV-');
                $inventoryNumber = 'INV-' . str_pad((string)$nextNum, 4, '0', STR_PAD_LEFT);
            }

            $dupInv = $pdo->prepare('SELECT id FROM book_copies WHERE UPPER(inventory_number) = ? LIMIT 1');
            $dupInv->execute([strtoupper($inventoryNumber)]);
            if ($dupInv->fetch()) {
                throw new RuntimeException("\"{$inventoryNumber}\" inventar nömrəsi artıq istifadə olunur.", 409);
            }

            if ($barcode !== '') {
                $dupBar = $pdo->prepare('SELECT id FROM book_copies WHERE barcode = ? LIMIT 1');
                $dupBar->execute([$barcode]);
                if ($dupBar->fetch()) {
                    throw new RuntimeException("\"{$barcode}\" barkodu artıq başqa nüsxəyə təyin edilib.", 409);
                }
            }

            $copyId = Security::generateId('c');
            $now = Security::utcNow();
            $ins = $pdo->prepare(
                "INSERT INTO book_copies
                 (id, book_id, book_title, book_author, inventory_number, barcode, shelf_location,
                  `condition`, status, added_date, audit_status, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Gözləyir', ?, ?)"
            );
            $ins->execute([
                $copyId,
                $bookId,
                $book['title'],
                $book['author'],
                $inventoryNumber,
                $barcode !== '' ? $barcode : null,
                $shelfLocation !== '' ? $shelfLocation : $book['initial_shelf'],
                Security::bakuToday(),
                $now,
                $now,
            ]);
            // Note: bind condition and status explicitly in order
            $pdo->prepare("UPDATE book_copies SET `condition` = ?, status = ? WHERE id = ?")
                ->execute([$condition, $status, $copyId]);

            BookModel::recalculateCounts($bookId);
            ActivityService::log($actor, 'copy.create', 'copy', $copyId, "{$inventoryNumber} ({$book['title']})");
            $pdo->commit();
            return CopyModel::findById($copyId);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function updateCopy(string $id, array $input, ?array $actor = null): array
    {
        $pdo = Database::getConnection();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('SELECT * FROM book_copies WHERE id = ? FOR UPDATE');
            $stmt->execute([$id]);
            $existing = $stmt->fetch();
            if (!$existing) {
                throw new RuntimeException('Nüsxə tapılmadı.', 404);
            }

            $inventoryNumber = array_key_exists('inventoryNumber', $input)
                ? strtoupper(Security::sanitizeString((string)$input['inventoryNumber']))
                : $existing['inventory_number'];
            $barcode = array_key_exists('barcode', $input)
                ? Security::sanitizeString((string)$input['barcode'])
                : ($existing['barcode'] ?? '');
            $shelfLocation = array_key_exists('shelfLocation', $input)
                ? Security::sanitizeString((string)$input['shelfLocation'])
                : $existing['shelf_location'];
            $condition = $input['condition'] ?? $existing['condition'];
            $status = $input['status'] ?? $existing['status'];
            $notes = array_key_exists('notes', $input)
                ? Security::sanitizeString((string)$input['notes'])
                : ($existing['notes'] ?? '');

            if ($inventoryNumber !== $existing['inventory_number']) {
                $dupInv = $pdo->prepare('SELECT id FROM book_copies WHERE UPPER(inventory_number) = ? AND id <> ? LIMIT 1');
                $dupInv->execute([strtoupper($inventoryNumber), $id]);
                if ($dupInv->fetch()) {
                    throw new RuntimeException("\"{$inventoryNumber}\" inventar nömrəsi artıq mövcuddur.", 409);
                }
            }

            if ($barcode !== '' && $barcode !== ($existing['barcode'] ?? '')) {
                $dupBar = $pdo->prepare('SELECT id FROM book_copies WHERE barcode = ? AND id <> ? LIMIT 1');
                $dupBar->execute([$barcode, $id]);
                if ($dupBar->fetch()) {
                    throw new RuntimeException("\"{$barcode}\" barkodu artıq istifadə olunur.", 409);
                }
            }

            $upd = $pdo->prepare(
                "UPDATE book_copies
                 SET inventory_number = ?, barcode = ?, shelf_location = ?, `condition` = ?, status = ?, notes = ?, updated_at = ?
                 WHERE id = ?"
            );
            $upd->execute([
                $inventoryNumber,
                $barcode !== '' ? $barcode : null,
                $shelfLocation,
                $condition,
                $status,
                $notes !== '' ? $notes : null,
                Security::utcNow(),
                $id,
            ]);

            BookModel::recalculateCounts($existing['book_id']);
            ActivityService::log($actor, 'copy.update', 'copy', $id, "{$inventoryNumber} ({$status})");
            $pdo->commit();
            return CopyModel::findById($id);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    public static function deleteCopy(string $id, ?array $actor = null): void
    {
        $pdo = Database::getConnection();
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('SELECT * FROM book_copies WHERE id = ? FOR UPDATE');
            $stmt->execute([$id]);
            $copy = $stmt->fetch();
            if (!$copy) {
                throw new RuntimeException('Nüsxə tapılmadı.', 404);
            }

            $activeLoanStmt = $pdo->prepare(
                "SELECT COUNT(*) AS cnt FROM loans WHERE copy_id = ? AND status IN ('Aktiv', 'Gecikib')"
            );
            $activeLoanStmt->execute([$id]);
            if ((int)($activeLoanStmt->fetch()['cnt'] ?? 0) > 0) {
                throw new RuntimeException('Bu nüsxə hazırda oxucudadır. Silməzdən əvvəl fonda qaytarılmalıdır.', 409);
            }

            $histLoanStmt = $pdo->prepare('SELECT COUNT(*) AS cnt FROM loans WHERE copy_id = ?');
            $histLoanStmt->execute([$id]);
            if ((int)($histLoanStmt->fetch()['cnt'] ?? 0) > 0) {
                // Safe archival as 'Silinib' to preserve loan history foreign keys
                $pdo->prepare("UPDATE book_copies SET status = 'Silinib', updated_at = ? WHERE id = ?")
                    ->execute([Security::utcNow(), $id]);
            } else {
                $pdo->prepare('DELETE FROM book_copies WHERE id = ?')->execute([$id]);
            }

            BookModel::recalculateCounts($copy['book_id']);
            ActivityService::log($actor, 'copy.delete', 'copy', $id, $copy['inventory_number']);
            $pdo->commit();
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
    }

    private static function nextInventoryNumber(string $prefix): int
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT inventory_number FROM book_copies WHERE inventory_number LIKE ?');
        $stmt->execute([$prefix . '%']);
        $max = 1000;
        $escaped = preg_quote($prefix, '/');
        foreach ($stmt->fetchAll() as $row) {
            if (preg_match('/^' . $escaped . '(\d+)$/i', (string)$row['inventory_number'], $m)) {
                $num = (int)$m[1];
                if ($num > $max) {
                    $max = $num;
                }
            }
        }
        return $max + 1;
    }

    private static function resolveCategoryId(string $categoryName): ?int
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare('SELECT id FROM categories WHERE name = ? LIMIT 1');
        $stmt->execute([$categoryName]);
        $row = $stmt->fetch();
        if ($row) {
            return (int)$row['id'];
        }

        $slug = strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '-', $categoryName) ?? 'cat', '-'));
        if ($slug === '') {
            $slug = 'cat-' . bin2hex(random_bytes(3));
        }

        try {
            $ins = $pdo->prepare('INSERT INTO categories (name, slug) VALUES (?, ?)');
            $ins->execute([$categoryName, $slug]);
            return (int)$pdo->lastInsertId();
        } catch (\Throwable) {
            $retry = $pdo->prepare('SELECT id FROM categories WHERE name = ? LIMIT 1');
            $retry->execute([$categoryName]);
            $found = $retry->fetch();
            return $found ? (int)$found['id'] : null;
        }
    }
}
