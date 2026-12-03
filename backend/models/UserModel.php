<?php
declare(strict_types=1);

namespace App\Models;

use App\Helpers\Security;

class UserModel extends BaseModel
{
    public static function findByEmail(string $email): ?array
    {
        $stmt = self::db()->prepare(
            "SELECT u.*, r.slug AS role_slug, r.name AS role_name
             FROM users u
             INNER JOIN roles r ON r.id = u.role_id
             WHERE LOWER(u.email) = ?
             LIMIT 1"
        );
        $stmt->execute([strtolower(trim($email))]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function findById(string $id): ?array
    {
        $stmt = self::db()->prepare(
            "SELECT u.*, r.slug AS role_slug, r.name AS role_name
             FROM users u
             INNER JOIN roles r ON r.id = u.role_id
             WHERE u.id = ?
             LIMIT 1"
        );
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row ?: null;
    }

    public static function mapSafeProfile(array $row): array
    {
        $roleSlug = $row['role_slug'] ?? $row['role'] ?? 'librarian';
        $category = $row['category'] ?? 'Müəllim';
        return [
            'uid' => $row['id'],
            'id' => $row['id'],
            'email' => $row['email'],
            'role' => $roleSlug,
            'roleName' => $row['role_name'] ?? $roleSlug,
            'accessRole' => in_array($roleSlug, ['admin', 'librarian', 'readonly'], true) ? 'librarian' : 'reader',
            'category' => $category,
            'categoryRole' => $category === 'Müəllim' ? 'teacher' : 'student',
            'firstName' => $row['first_name'],
            'lastName' => $row['last_name'],
            'phone' => $row['phone'] ?? '',
            'department' => $row['department'] ?? '',
            'status' => $row['status'] ?? 'active',
            'createdAt' => Security::toIsoUtc($row['created_at'] ?? null),
            'updatedAt' => Security::toIsoUtc($row['updated_at'] ?? null),
        ];
    }

    public static function countAdmins(): int
    {
        $stmt = self::db()->query(
            "SELECT COUNT(*) AS cnt FROM users WHERE role_slug = 'admin' AND status = 'active'"
        );
        $row = $stmt->fetch();
        return (int)($row['cnt'] ?? 0);
    }
}
