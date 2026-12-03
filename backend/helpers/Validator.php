<?php
declare(strict_types=1);

namespace App\Helpers;

class Validator
{
    public static function requireFields(array $data, array $rules): array
    {
        $errors = [];
        foreach ($rules as $field => $label) {
            $val = $data[$field] ?? null;
            if ($val === null || (is_string($val) && trim($val) === '')) {
                $errors[$field] = "{$label} sahəsi tələb olunur.";
            }
        }
        return $errors;
    }

    public static function validateEmail(?string $email): bool
    {
        if ($email === null || trim($email) === '') {
            return false;
        }
        return filter_var(trim($email), FILTER_VALIDATE_EMAIL) !== false;
    }

    public static function validateDate(?string $date): bool
    {
        if (!$date) {
            return false;
        }
        $d = \DateTime::createFromFormat('Y-m-d', $date);
        return $d !== false && $d->format('Y-m-d') === $date;
    }

    public static function validateEnum(string $value, array $allowed): bool
    {
        return in_array($value, $allowed, true);
    }

    public static function jsonBody(): array
    {
        $raw = file_get_contents('php://input');
        if ($raw === false || trim($raw) === '') {
            return [];
        }
        $decoded = json_decode($raw, true);
        if (!is_array($decoded)) {
            Response::error('Sorğu gövdəsi düzgün JSON formatında deyil.', 400);
        }
        return $decoded;
    }
}
