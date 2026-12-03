-- ============================================================================
-- LIBRA AI - Initial System Metadata Seed
-- Contains ONLY roles, permissions, default categories, and system settings.
-- Does NOT insert any fake books, fake readers, fake loans, or fake stats.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

USE `libra_ai`;

-- 1. Roles
INSERT INTO `roles` (`slug`, `name`, `description`) VALUES
  ('admin', 'Administrator', 'Tam sistem səlahiyyətləri, istifadəçi idarəetməsi və məlumat miqrasiyası'),
  ('librarian', 'Kitabxanaçı', 'Kitab fondu, oxucular, dövriyyə, inventarlaşdırma və e-kitabxana idarəetməsi'),
  ('readonly', 'Yalnız oxu istifadəçisi', 'Məlumatlara, kataloqa və hesabatlara yalnız baxış icazəsi'),
  ('reader', 'Oxucu', 'Oxucu portalı və elektron kataloqdan istifadə icazəsi')
ON DUPLICATE KEY UPDATE
  `name` = VALUES(`name`),
  `description` = VALUES(`description`);

-- 2. Permissions
INSERT INTO `permissions` (`slug`, `name`, `module`, `description`) VALUES
  ('dashboard.view', 'İdarəetmə panelinə baxış', 'dashboard', 'Statistika və qrafiklərə baxış'),
  ('books.view', 'Kitab fonduna baxış', 'books', 'Kitab siyahısı və detallara baxış'),
  ('books.manage', 'Kitab fondunu idarə etmək', 'books', 'Kitab əlavə etmək, redaktə etmək, arxivləmək və silmək'),
  ('copies.manage', 'Fiziki nüsxələri idarə etmək', 'copies', 'Nüsxə yaratmaq, redaktə etmək və silmək'),
  ('readers.view', 'Oxuculara baxış', 'readers', 'Oxucu siyahısı və profillərə baxış'),
  ('readers.manage', 'Oxucuları idarə etmək', 'readers', 'Oxucu əlavə, redaktə, təsdiq, blok və silmə'),
  ('loans.view', 'Dövriyyəyə baxış', 'loans', 'İstiqraz və qaytarılma siyahısına baxış'),
  ('loans.manage', 'Kitab vermək və qaytarmaq', 'loans', 'İstiqraz və qaytarılma əməliyyatları'),
  ('reservations.view', 'Rezervasiyalara baxış', 'reservations', 'Rezervasiya siyahısına baxış'),
  ('reservations.manage', 'Rezervasiyaları idarə etmək', 'reservations', 'Rezervasiya yaratmaq, nüsxə ayırmaq və ləğv etmək'),
  ('inventory.view', 'İnventarlaşdırmaya baxış', 'inventory', 'Audit siyahısına və tarixçəsinə baxış'),
  ('inventory.manage', 'İnventar yoxlanışı aparmaq', 'inventory', 'Rəf və nüsxə auditini təsdiqləmək'),
  ('digital.view', 'E-Kitabxanaya baxış', 'digital', 'Rəqəmsal resurslara baxış və yükləmə'),
  ('digital.manage', 'E-Kitabxananı idarə etmək', 'digital', 'Elektron resurs yükləmək, redaktə və silmək'),
  ('reports.view', 'Hesabatlara baxış', 'reports', 'Statistik hesabatlara baxış və ixrac'),
  ('logs.view', 'Fəaliyyət jurnallarına baxış', 'logs', 'Sistem və sinxronizasiya loglarına baxış'),
  ('migration.manage', 'Məlumat miqrasiyası', 'migration', 'LocalStorage / JSON idxal və ixrac əməliyyatları'),
  ('users.manage', 'Sistem istifadəçilərini idarə etmək', 'users', 'Admin və kitabxanaçı hesablarının idarəetməsi'),
  ('settings.manage', 'Sistem tənzimləmələri', 'settings', 'Kitabxana tənzimləmələrini yeniləmək')
ON DUPLICATE KEY UPDATE
  `name` = VALUES(`name`),
  `module` = VALUES(`module`),
  `description` = VALUES(`description`);

-- 3. Role Permissions
-- Admin gets all permissions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id`
FROM `roles` r
CROSS JOIN `permissions` p
WHERE r.`slug` = 'admin';

-- Librarian gets library operational permissions
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id`
FROM `roles` r
INNER JOIN `permissions` p ON p.`slug` IN (
  'dashboard.view',
  'books.view', 'books.manage',
  'copies.manage',
  'readers.view', 'readers.manage',
  'loans.view', 'loans.manage',
  'reservations.view', 'reservations.manage',
  'inventory.view', 'inventory.manage',
  'digital.view', 'digital.manage',
  'reports.view',
  'logs.view'
)
WHERE r.`slug` = 'librarian';

-- Read-only user gets view permissions only
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id`
FROM `roles` r
INNER JOIN `permissions` p ON p.`slug` IN (
  'dashboard.view',
  'books.view',
  'readers.view',
  'loans.view',
  'reservations.view',
  'inventory.view',
  'digital.view',
  'reports.view',
  'logs.view'
)
WHERE r.`slug` = 'readonly';

-- Reader gets catalog & digital library view
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_id`)
SELECT r.`id`, p.`id`
FROM `roles` r
INNER JOIN `permissions` p ON p.`slug` IN (
  'books.view',
  'digital.view'
)
WHERE r.`slug` = 'reader';

-- 4. Default Book Categories (Matching existing UI categories)
INSERT INTO `categories` (`name`, `slug`, `color`) VALUES
  ('İnformasiya Texnologiyaları', 'informasiya-texnologiyalari', '#4F46E5'),
  ('Avtomobil Mühəndisliyi', 'avtomobil-muhendisliyi', '#0EA5E9'),
  ('Elektrotexnika və Energetika', 'elektrotexnika-ve-energetika', '#10B981'),
  ('Dərslik və Metodiki Vəsait', 'derslik-ve-metodiki-vesait', '#F59E0B'),
  ('Bədii Ədəbiyyat', 'bedii-edebiyyat', '#EC4899'),
  ('Riyaziyyat və Təbiət Elmləri', 'riyaziyyat-ve-tebiet-elmleri', '#8B5CF6'),
  ('Tarix və İctimaiyyət', 'tarix-ve-ictimaiyyet', '#6366F1'),
  ('Aqrar və Kənd Təsərrüfatı', 'aqrar-ve-kend-teserrufati', '#22C55E'),
  ('Qida və Xidmət Sahəsi', 'qida-ve-xidmet-sahesi', '#F97316'),
  ('Digər', 'diger', '#64748B')
ON DUPLICATE KEY UPDATE
  `color` = VALUES(`color`);

-- 5. Default System Settings
INSERT INTO `settings` (`setting_key`, `setting_value`, `setting_group`, `description`) VALUES
  ('institution_name', 'Lənkəran Dövlət Peşə Təhsil Mərkəzi', 'general', 'Təhsil müəssisəsinin rəsmi adı'),
  ('library_name', 'Peşə Kitabxanası', 'general', 'Kitabxana sisteminin adı'),
  ('default_loan_days', '14', 'circulation', 'Standart kitab verilmə müddəti (gün)'),
  ('default_student_limit', '5', 'circulation', 'Tələbələr üçün standart kitab limiti'),
  ('default_teacher_limit', '10', 'circulation', 'Müəllimlər üçün standart kitab limiti'),
  ('timezone', 'Asia/Baku', 'general', 'Yerli vaxt zonası')
ON DUPLICATE KEY UPDATE
  `description` = VALUES(`description`);
