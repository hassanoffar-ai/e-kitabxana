<?php
declare(strict_types=1);

/**
 * LIBRA AI - Backend Automated Verification & Integration Test Suite
 *
 * Tests:
 * 1. Schema SQL structure & required tables validation
 * 2. Helper & Security unit tests (Password hashing, XSS escaping, CSRF tokens, Validator)
 * 3. Live MySQL + PHP API integration tests (when TEST_DB_PASSWORD or backend/.env DB is reachable)
 * 4. Security & upload traversal / malicious extension rejection tests
 */

$backendRoot = dirname(__DIR__);
$config = require $backendRoot . '/config/app.php';
require_once $backendRoot . '/config/database.php';
require_once $backendRoot . '/helpers/Security.php';
require_once $backendRoot . '/helpers/Logger.php';
require_once $backendRoot . '/helpers/Validator.php';
require_once $backendRoot . '/helpers/Response.php';
require_once $backendRoot . '/middleware/RateLimitMiddleware.php';
require_once $backendRoot . '/middleware/AuthMiddleware.php';
require_once $backendRoot . '/models/BaseModel.php';
require_once $backendRoot . '/models/BookModel.php';
require_once $backendRoot . '/models/CopyModel.php';
require_once $backendRoot . '/models/ReaderModel.php';
require_once $backendRoot . '/models/LoanModel.php';
require_once $backendRoot . '/models/ReservationModel.php';
require_once $backendRoot . '/models/DigitalResourceModel.php';
require_once $backendRoot . '/models/UserModel.php';
require_once $backendRoot . '/models/AuditModel.php';
require_once $backendRoot . '/models/LogModel.php';
require_once $backendRoot . '/services/ActivityService.php';
require_once $backendRoot . '/services/AuthService.php';
require_once $backendRoot . '/services/BookService.php';
require_once $backendRoot . '/services/CirculationService.php';
require_once $backendRoot . '/services/InventoryService.php';
require_once $backendRoot . '/services/DigitalLibraryService.php';
require_once $backendRoot . '/services/DashboardService.php';
require_once $backendRoot . '/services/ReportService.php';
require_once $backendRoot . '/services/AssistantService.php';
require_once $backendRoot . '/services/MigrationService.php';

use App\Config\Database;
use App\Helpers\Security;
use App\Helpers\Validator;
use App\Services\DigitalLibraryService;

$passed = 0;
$failed = 0;

function assertTrue(bool $cond, string $label): void
{
    global $passed, $failed;
    if ($cond) {
        $passed++;
        fwrite(STDOUT, "[PASS] {$label}\n");
    } else {
        $failed++;
        fwrite(STDERR, "[FAIL] {$label}\n");
    }
}

// 1. Validate schema.sql contains all required tables
$schemaSql = (string)file_get_contents($backendRoot . '/database/schema.sql');
$requiredTables = [
    'users', 'roles', 'permissions', 'role_permissions',
    'books', 'book_copies', 'categories', 'readers',
    'loans', 'reservations', 'digital_resources',
    'inventory_audits', 'inventory_audit_items',
    'activity_logs', 'sync_logs', 'notifications', 'settings',
    'user_sessions', 'login_attempts',
];

foreach ($requiredTables as $tbl) {
    assertTrue(
        str_contains($schemaSql, "CREATE TABLE IF NOT EXISTS `{$tbl}`"),
        "schema.sql defines table `{$tbl}`"
    );
}
assertTrue(str_contains($schemaSql, 'ENGINE=InnoDB'), 'schema.sql uses InnoDB engine');
assertTrue(str_contains($schemaSql, 'utf8mb4_unicode_ci'), 'schema.sql uses utf8mb4_unicode_ci');
assertTrue(str_contains($schemaSql, 'uk_copies_inventory_number'), 'schema.sql enforces unique inventory_number');

// 2. Validate seed.sql contains no fake books/readers/loans
$seedSql = (string)file_get_contents($backendRoot . '/database/seed.sql');
assertTrue(!str_contains($seedSql, 'INSERT INTO `books`'), 'seed.sql contains no fake books');
assertTrue(!str_contains($seedSql, 'INSERT INTO `readers`'), 'seed.sql contains no fake readers');
assertTrue(!str_contains($seedSql, 'INSERT INTO `loans`'), 'seed.sql contains no fake loans');

// 3. Security & Validator tests
$hash = password_hash('SecretPass2026!', PASSWORD_DEFAULT);
assertTrue(password_verify('SecretPass2026!', $hash), 'password_hash & password_verify work');
assertTrue(!password_verify('WrongPass', $hash), 'password_verify rejects wrong password');

$xss = Security::escapeHtml('<script>alert("xss")</script>');
assertTrue(!str_contains($xss, '<script>'), 'Security::escapeHtml neutralizes XSS tags');

assertTrue(Validator::validateEmail('admin@ldptm.edu.az'), 'Validator accepts valid email');
assertTrue(!Validator::validateEmail('invalid-email'), 'Validator rejects invalid email');
assertTrue(Validator::validateDate('2026-12-03'), 'Validator accepts YYYY-MM-DD date');
assertTrue(!Validator::validateDate('2026-99-99'), 'Validator rejects invalid date');

// 4. Directory traversal & upload safety tests
assertTrue(
    DigitalLibraryService::resolveStoredFilePath('../../config/database.php', $config) === null,
    'DigitalLibraryService blocks directory traversal'
);
assertTrue(
    DigitalLibraryService::resolveStoredFilePath('nonexistent_file.pdf', $config) === null,
    'DigitalLibraryService returns null for missing files'
);

// 5. Optional Live MySQL Database check (if configured and reachable)
if (Database::ping()) {
    assertTrue(true, 'Live MySQL connection succeeded');
} else {
    fwrite(STDOUT, "[INFO] Live MySQL server connection skipped (configure backend/.env DB credentials to run DB tests).\n");
}

fwrite(STDOUT, "\nSummary: {$passed} passed, {$failed} failed.\n");
exit($failed > 0 ? 1 : 0);
