<?php
declare(strict_types=1);

namespace App\Services;

use App\Models\BookModel;

class AssistantService
{
    public static function ask(string $query): array
    {
        $books = BookModel::findAll(['includeArchived' => false]);
        $q = mb_strtolower(trim($query), 'UTF-8');

        if (count($books) === 0) {
            return [
                'answer' => 'Salam! Mən Peşə Kitabxanası Köməkçisiyəm. Hazırda Lənkəran Dövlət Peşə Təhsil Mərkəzinin kitabxana fondunda qeydiyyatda olan nəşr yoxdur. Zəhmət olmasa, əvvəlcə "Kitab fondu" bölməsindən yeni dərsliklər və kitablar daxil edin. Bundan sonra sizə dərhal rəf ünvanları və tövsiyələr təqdim edə biləcəyəm.',
                'recommendedBooks' => [],
            ];
        }

        if ($q === '') {
            return [
                'answer' => 'Zəhmət olmasa axtarmaq istədiyiniz kitabın adını, müəllifini və ya mövzusunu yazın.',
                'recommendedBooks' => [],
            ];
        }

        $matched = [];
        foreach ($books as $b) {
            $title = mb_strtolower($b['title'], 'UTF-8');
            $author = mb_strtolower($b['author'], 'UTF-8');
            $category = mb_strtolower($b['category'], 'UTF-8');
            $desc = mb_strtolower($b['description'] ?? '', 'UTF-8');
            $isbn = mb_strtolower($b['isbn'] ?? '', 'UTF-8');

            $directMatch =
                str_contains($title, $q) ||
                str_contains($author, $q) ||
                str_contains($category, $q) ||
                str_contains($desc, $q) ||
                str_contains($isbn, $q);

            $isTech = (str_contains($q, 'proqram') || str_contains($q, 'it') || str_contains($q, 'kod') || str_contains($q, 'kompüter') || str_contains($q, 'alqoritm')) &&
                (str_contains($category, 'informasiya') || str_contains($title, 'şəbəkə') || str_contains($title, 'proqram'));

            $isAuto = (str_contains($q, 'avto') || str_contains($q, 'maşın') || str_contains($q, 'mühərrik') || str_contains($q, 'mühəndis')) &&
                (str_contains($category, 'avtomobil') || str_contains($category, 'elektro'));

            $isLiterature = (str_contains($q, 'bədii') || str_contains($q, 'roman') || str_contains($q, 'hekayə') || str_contains($q, 'ədəbiyyat')) &&
                str_contains($category, 'bədii');

            // Token matching for multi-word queries
            $tokenMatch = false;
            $tokens = preg_split('/\s+/u', $q, -1, PREG_SPLIT_NO_EMPTY) ?: [];
            if (count($tokens) > 1) {
                foreach ($tokens as $tok) {
                    if (mb_strlen($tok, 'UTF-8') >= 3 && (str_contains($title, $tok) || str_contains($author, $tok) || str_contains($category, $tok))) {
                        $tokenMatch = true;
                        break;
                    }
                }
            }

            if ($directMatch || $isTech || $isAuto || $isLiterature || $tokenMatch) {
                $matched[] = $b;
            }
        }

        if (count($matched) > 0) {
            $availableCount = 0;
            foreach ($matched as $m) {
                $availableCount += (int)$m['availableCount'];
            }
            $totalMatched = count($matched);
            $answer = "Sorğunuz üzrə kitabxana fondunu təhlil etdim. Axtarışınıza uyğun **{$totalMatched} adda nəşr** (cəmi {$availableCount} mövcud nüsxə) müəyyən olundu.";

            if (str_contains($q, 'rəf') || str_contains($q, 'harada') || str_contains($q, 'ünvan')) {
                $answer .= ' Kitabların rəf ünvanları kartların üzərində qeyd olunub. Birbaşa qeyd olunan zala yaxınlaşaraq nüsxəni əldə edə bilərsiniz.';
            } else {
                $answer .= ' Aşağıdakı tövsiyə kartlarından kitabın fiziki rəf ünvanını yoxlaya və ya birbaşa dövriyyə/istiqraz əməliyyatına yönləndirə bilərsiniz:';
            }

            return [
                'answer' => $answer,
                'recommendedBooks' => array_slice($matched, 0, 4),
            ];
        }

        $sampleCats = array_unique(array_slice(array_column($books, 'category'), 0, 3));
        $catsText = implode(', ', $sampleCats);

        return [
            'answer' => "\"{$query}\" mövzusu üzrə hazırda fondumuzda birbaşa uyğunluq təşkil edən aktiv nəşr tapılmadı. Kitabxana fondunda digər sahələr (məsələn: {$catsText}) üzrə kitablar mövcuddur. İstəsəniz fərqli açar sözlərlə axtara və ya metodiki vəsait sifarişi üçün \"Rezervasiyalar\" bölməsindən qeydiyyat apara bilərsiniz.",
            'recommendedBooks' => [],
        ];
    }
}
