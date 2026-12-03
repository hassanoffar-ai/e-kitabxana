-- ============================================================================
-- LIBRA AI - Peşə Kitabxanası İdarəetmə Sistemi
-- Lənkəran Dövlət Peşə Təhsil Mərkəzi
-- Production MySQL 8+ / MariaDB 10.4+ Database Schema
-- Charset: utf8mb4 / Collation: utf8mb4_unicode_ci
-- Engine: InnoDB | Timestamps: UTC
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `libra_ai`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `libra_ai`;

-- ----------------------------------------------------------------------------
-- 1. ROLES & PERMISSIONS (RBAC)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `roles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(50) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_roles_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `permissions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(100) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `module` VARCHAR(60) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_permissions_slug` (`slug`),
  KEY `idx_permissions_module` (`module`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `role_permissions` (
  `role_id` INT UNSIGNED NOT NULL,
  `permission_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`role_id`, `permission_id`),
  CONSTRAINT `fk_rp_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rp_permission` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. USERS (Staff: Administrator, Librarian, Read-Only) & AUTHENTICATION
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL,
  `role_id` INT UNSIGNED NOT NULL,
  `role_slug` VARCHAR(50) NOT NULL DEFAULT 'librarian',
  `email` VARCHAR(191) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `first_name` VARCHAR(100) NOT NULL,
  `last_name` VARCHAR(100) NOT NULL,
  `phone` VARCHAR(40) DEFAULT NULL,
  `category` VARCHAR(60) NOT NULL DEFAULT 'Müəllim',
  `department` VARCHAR(150) DEFAULT NULL,
  `status` ENUM('active', 'pending', 'blocked') NOT NULL DEFAULT 'active',
  `last_login_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_users_email` (`email`),
  KEY `idx_users_role_id` (`role_id`),
  KEY `idx_users_status` (`status`),
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_type` ENUM('user', 'reader') NOT NULL,
  `actor_id` VARCHAR(64) NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `csrf_token` CHAR(64) NOT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `user_agent` VARCHAR(255) DEFAULT NULL,
  `expires_at` DATETIME NOT NULL,
  `last_active_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_sessions_token_hash` (`token_hash`),
  KEY `idx_user_sessions_actor` (`actor_type`, `actor_id`),
  KEY `idx_user_sessions_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `login_attempts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `identifier` VARCHAR(191) NOT NULL,
  `ip_address` VARCHAR(45) NOT NULL,
  `success` TINYINT(1) NOT NULL DEFAULT 0,
  `attempted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_login_attempts_lookup` (`ip_address`, `identifier`, `attempted_at`),
  KEY `idx_login_attempts_time` (`attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. CATEGORIES & BOOKS & PHYSICAL COPIES
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `color` VARCHAR(20) DEFAULT '#4F46E5',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_categories_name` (`name`),
  UNIQUE KEY `uk_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `books` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `author` VARCHAR(255) NOT NULL,
  `isbn` VARCHAR(64) DEFAULT NULL,
  `udk` VARCHAR(64) DEFAULT NULL,
  `category_id` INT UNSIGNED DEFAULT NULL,
  `category` VARCHAR(120) NOT NULL DEFAULT 'Ümumi',
  `publisher` VARCHAR(191) DEFAULT NULL,
  `publication_year` VARCHAR(20) DEFAULT NULL,
  `pages` INT UNSIGNED DEFAULT NULL,
  `language` VARCHAR(40) NOT NULL DEFAULT 'Azərbaycan',
  `copies_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `available_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `initial_shelf` VARCHAR(150) NOT NULL DEFAULT 'Zal 1, Rəf A-1',
  `description` TEXT DEFAULT NULL,
  `is_archived` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_books_title` (`title`(191)),
  KEY `idx_books_author` (`author`(191)),
  KEY `idx_books_isbn` (`isbn`),
  KEY `idx_books_category` (`category`),
  KEY `idx_books_language` (`language`),
  KEY `idx_books_archived` (`is_archived`),
  KEY `idx_books_category_id` (`category_id`),
  CONSTRAINT `fk_books_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `book_copies` (
  `id` VARCHAR(64) NOT NULL,
  `book_id` VARCHAR(64) NOT NULL,
  `book_title` VARCHAR(255) NOT NULL,
  `book_author` VARCHAR(255) NOT NULL,
  `inventory_number` VARCHAR(64) NOT NULL,
  `barcode` VARCHAR(64) DEFAULT NULL,
  `shelf_location` VARCHAR(150) NOT NULL DEFAULT 'Zal 1, Rəf A-1',
  `condition` ENUM('Əla', 'Yaxşı', 'Təmirə ehtiyac var', 'Yararsız') NOT NULL DEFAULT 'Əla',
  `status` ENUM('Fondda', 'Oxucuda', 'Silinib', 'İtmiş') NOT NULL DEFAULT 'Fondda',
  `added_date` DATE NOT NULL,
  `last_audit_date` DATE DEFAULT NULL,
  `audit_status` ENUM('Yoxlanılıb', 'Gözləyir') NOT NULL DEFAULT 'Gözləyir',
  `notes` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_copies_inventory_number` (`inventory_number`),
  UNIQUE KEY `uk_copies_barcode` (`barcode`),
  KEY `idx_copies_book_id` (`book_id`),
  KEY `idx_copies_status` (`status`),
  KEY `idx_copies_condition` (`condition`),
  KEY `idx_copies_shelf` (`shelf_location`),
  KEY `idx_copies_audit_status` (`audit_status`),
  CONSTRAINT `fk_copies_book` FOREIGN KEY (`book_id`) REFERENCES `books` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. READERS
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `readers` (
  `id` VARCHAR(64) NOT NULL,
  `ticket_number` VARCHAR(32) NOT NULL,
  `first_name` VARCHAR(100) NOT NULL,
  `last_name` VARCHAR(100) NOT NULL,
  `father_name` VARCHAR(100) DEFAULT NULL,
  `category` ENUM('Tələbə', 'Müəllim', 'Əməkdaş') NOT NULL DEFAULT 'Tələbə',
  `role` ENUM('student', 'teacher', 'staff') NOT NULL DEFAULT 'student',
  `access_role` ENUM('reader', 'librarian') NOT NULL DEFAULT 'reader',
  `department` VARCHAR(191) NOT NULL DEFAULT '',
  `specialty` VARCHAR(191) DEFAULT NULL,
  `course_year` VARCHAR(60) DEFAULT NULL,
  `position` VARCHAR(191) DEFAULT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `password_hash` VARCHAR(255) DEFAULT NULL,
  `max_book_limit` INT UNSIGNED NOT NULL DEFAULT 5,
  `status` VARCHAR(32) NOT NULL DEFAULT 'active',
  `registered_date` DATE NOT NULL,
  `notes` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_readers_ticket_number` (`ticket_number`),
  UNIQUE KEY `uk_readers_email` (`email`),
  KEY `idx_readers_category` (`category`),
  KEY `idx_readers_status` (`status`),
  KEY `idx_readers_name` (`first_name`, `last_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. LOANS (CIRCULATION) & RESERVATIONS
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `loans` (
  `id` VARCHAR(64) NOT NULL,
  `reader_id` VARCHAR(64) NOT NULL,
  `reader_name` VARCHAR(220) NOT NULL,
  `reader_ticket` VARCHAR(32) NOT NULL,
  `reader_role` VARCHAR(32) DEFAULT NULL,
  `reader_category` VARCHAR(32) DEFAULT NULL,
  `specialty` VARCHAR(191) DEFAULT NULL,
  `course_year` VARCHAR(60) DEFAULT NULL,
  `position` VARCHAR(191) DEFAULT NULL,
  `reader_type_snapshot` VARCHAR(255) DEFAULT NULL,
  `book_id` VARCHAR(64) NOT NULL,
  `book_title` VARCHAR(255) NOT NULL,
  `book_author` VARCHAR(255) NOT NULL,
  `copy_id` VARCHAR(64) NOT NULL,
  `inventory_number` VARCHAR(64) NOT NULL,
  `issue_date` DATE NOT NULL,
  `due_date` DATE NOT NULL,
  `return_date` DATE DEFAULT NULL,
  `status` ENUM('Aktiv', 'Qaytarılıb', 'Gecikib') NOT NULL DEFAULT 'Aktiv',
  `condition_at_issue` VARCHAR(60) NOT NULL,
  `condition_at_return` VARCHAR(60) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `issued_by` VARCHAR(64) DEFAULT NULL,
  `returned_by` VARCHAR(64) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_loans_reader_id` (`reader_id`),
  KEY `idx_loans_book_id` (`book_id`),
  KEY `idx_loans_copy_id` (`copy_id`),
  KEY `idx_loans_status` (`status`),
  KEY `idx_loans_issue_date` (`issue_date`),
  KEY `idx_loans_due_date` (`due_date`),
  KEY `idx_loans_copy_status` (`copy_id`, `status`),
  CONSTRAINT `fk_loans_reader` FOREIGN KEY (`reader_id`) REFERENCES `readers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_loans_book` FOREIGN KEY (`book_id`) REFERENCES `books` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_loans_copy` FOREIGN KEY (`copy_id`) REFERENCES `book_copies` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `reservations` (
  `id` VARCHAR(64) NOT NULL,
  `reader_id` VARCHAR(64) NOT NULL,
  `reader_name` VARCHAR(220) NOT NULL,
  `reader_ticket` VARCHAR(32) NOT NULL,
  `book_id` VARCHAR(64) NOT NULL,
  `book_title` VARCHAR(255) NOT NULL,
  `book_author` VARCHAR(255) NOT NULL,
  `reserved_date` DATE NOT NULL,
  `queue_position` INT UNSIGNED NOT NULL DEFAULT 1,
  `status` ENUM('Gözləyir', 'Nüsxə ayrıldı', 'Ləğv edildi', 'Tamamlandı') NOT NULL DEFAULT 'Gözləyir',
  `assigned_copy_id` VARCHAR(64) DEFAULT NULL,
  `assigned_inventory_number` VARCHAR(64) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_reservations_reader_id` (`reader_id`),
  KEY `idx_reservations_book_id` (`book_id`),
  KEY `idx_reservations_status` (`status`),
  KEY `idx_reservations_assigned_copy` (`assigned_copy_id`),
  CONSTRAINT `fk_reservations_reader` FOREIGN KEY (`reader_id`) REFERENCES `readers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_reservations_book` FOREIGN KEY (`book_id`) REFERENCES `books` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_reservations_copy` FOREIGN KEY (`assigned_copy_id`) REFERENCES `book_copies` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. DIGITAL LIBRARY (E-KİTABXANA)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `digital_resources` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `author` VARCHAR(255) NOT NULL,
  `category` VARCHAR(120) NOT NULL DEFAULT 'Ümumi',
  `format` VARCHAR(20) NOT NULL DEFAULT 'PDF',
  `file_format` VARCHAR(20) NOT NULL DEFAULT 'PDF',
  `file_size` VARCHAR(40) NOT NULL DEFAULT '0 KB',
  `file_size_bytes` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `file_url` VARCHAR(512) NOT NULL DEFAULT '',
  `file_name` VARCHAR(255) NOT NULL DEFAULT '',
  `original_file_name` VARCHAR(255) NOT NULL DEFAULT '',
  `storage_path` VARCHAR(255) NOT NULL DEFAULT '',
  `mime_type` VARCHAR(150) DEFAULT NULL,
  `is_external` TINYINT(1) NOT NULL DEFAULT 0,
  `description` TEXT DEFAULT NULL,
  `upload_date` DATE NOT NULL,
  `download_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `uploaded_by` VARCHAR(64) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_digital_category` (`category`),
  KEY `idx_digital_format` (`format`),
  KEY `idx_digital_title` (`title`(191))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. INVENTORY AUDITS & ITEMS
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `inventory_audits` (
  `id` VARCHAR(64) NOT NULL,
  `audit_name` VARCHAR(191) NOT NULL,
  `shelf_scope` VARCHAR(150) NOT NULL DEFAULT 'Bütün Rəflər',
  `started_by` VARCHAR(64) DEFAULT NULL,
  `total_checked` INT UNSIGNED NOT NULL DEFAULT 0,
  `verified_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `missing_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `damaged_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `status` ENUM('Davam edir', 'Tamamlanıb') NOT NULL DEFAULT 'Tamamlanıb',
  `started_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `completed_at` DATETIME DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_audits_status` (`status`),
  KEY `idx_audits_started_at` (`started_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `inventory_audit_items` (
  `id` VARCHAR(64) NOT NULL,
  `audit_id` VARCHAR(64) NOT NULL,
  `copy_id` VARCHAR(64) NOT NULL,
  `inventory_number` VARCHAR(64) NOT NULL,
  `previous_status` VARCHAR(40) NOT NULL,
  `new_status` VARCHAR(40) NOT NULL,
  `previous_condition` VARCHAR(40) NOT NULL,
  `new_condition` VARCHAR(40) NOT NULL,
  `shelf_location` VARCHAR(150) NOT NULL,
  `verified_by` VARCHAR(64) DEFAULT NULL,
  `verified_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `notes` VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_audit_items_audit_id` (`audit_id`),
  KEY `idx_audit_items_copy_id` (`copy_id`),
  KEY `idx_audit_items_verified_at` (`verified_at`),
  CONSTRAINT `fk_audit_items_audit` FOREIGN KEY (`audit_id`) REFERENCES `inventory_audits` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_audit_items_copy` FOREIGN KEY (`copy_id`) REFERENCES `book_copies` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. LOGS, NOTIFICATIONS & SETTINGS
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `activity_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_type` ENUM('user', 'reader', 'system') NOT NULL DEFAULT 'system',
  `actor_id` VARCHAR(64) DEFAULT NULL,
  `actor_name` VARCHAR(191) DEFAULT NULL,
  `action_type` VARCHAR(80) NOT NULL,
  `entity_type` VARCHAR(60) NOT NULL,
  `entity_id` VARCHAR(64) DEFAULT NULL,
  `entity_title` VARCHAR(255) DEFAULT NULL,
  `details` LONGTEXT DEFAULT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_activity_created_at` (`created_at`),
  KEY `idx_activity_entity` (`entity_type`, `entity_id`),
  KEY `idx_activity_action` (`action_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sync_logs` (
  `id` VARCHAR(64) NOT NULL,
  `action_type` VARCHAR(80) NOT NULL,
  `entity_title` VARCHAR(255) NOT NULL,
  `status` ENUM('Uğurlu', 'Gözləyir', 'Xəta') NOT NULL DEFAULT 'Uğurlu',
  `idempotency_key` VARCHAR(120) DEFAULT NULL,
  `details` TEXT DEFAULT NULL,
  `synced_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sync_logs_idempotency` (`idempotency_key`),
  KEY `idx_sync_logs_status` (`status`),
  KEY `idx_sync_logs_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` VARCHAR(64) NOT NULL,
  `target_type` ENUM('admin', 'reader', 'all') NOT NULL DEFAULT 'admin',
  `target_id` VARCHAR(64) DEFAULT NULL,
  `title` VARCHAR(191) NOT NULL,
  `message` TEXT NOT NULL,
  `type` ENUM('info', 'warning', 'danger', 'success') NOT NULL DEFAULT 'info',
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_target` (`target_type`, `target_id`, `is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `settings` (
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` TEXT DEFAULT NULL,
  `setting_group` VARCHAR(50) NOT NULL DEFAULT 'general',
  `description` VARCHAR(255) DEFAULT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`),
  KEY `idx_settings_group` (`setting_group`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
