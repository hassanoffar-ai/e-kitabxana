# LIBRA AI – Peşə Kitabxanası İdarəetmə Sistemi (PHP + MySQL Backend)

**Lənkəran Dövlət Peşə Təhsil Mərkəzi** üçün hazırlanmış tam müstəqil, heç bir xarici bulud xidmətindən (Firebase, Supabase, Vercel Blob və s.) asılı olmayan **PHP 8.2+ & MySQL 8+ / MariaDB** əsaslı backend və **Next.js 14** frontend sistemi.

---

## 1. Texniki Tələblər

- **PHP:** `8.2` və ya daha yuxarı
- **Tələb olunan PHP genişlənmələri (extensions):**
  - `pdo_mysql`
  - `mbstring`
  - `fileinfo`
  - `openssl`
  - `json`
- **Verilənlər bazası:** `MySQL 8.0+` və ya `MariaDB 10.4+` (`InnoDB`, `utf8mb4_unicode_ci`)
- **Veb server:** Apache (`mod_rewrite` və `mod_headers` aktiv olmalıdır)
- **Frontend quruluşu üçün:** `Node.js 18+` və `npm` (yalnız inkişaf və statik `out/` quruluşu üçün; istehsalda Apache təkbaşına işləyə bilər)

---

## 2. XAMPP üzərində Quraşdırma və Yerləşdirmə (Windows)

1. XAMPP-ı işə salın (**Apache** və **MySQL** xidmətlərini `Start` edin).
2. Layihə qovluğunu XAMPP `htdocs` qovluğuna yerləşdirin və ya qovluq yaradın:
   ```text
   C:\xampp\htdocs\libra-ai\
   ├── backend\
   ├── app\
   ├── components\
   └── ...
   ```
3. Apache `httpd.conf` faylında `mod_rewrite` modulunun aktiv olduğundan (`LoadModule rewrite_module modules/mod_rewrite.so`) və `htdocs` üçün `AllowOverride All` təyin edildiyindən əmin olun.
4. `php.ini` faylında genişlənmələrin aktiv olduğunu və fayl yükləmə limitlərini yoxlayın:
   ```ini
   extension=pdo_mysql
   extension=mbstring
   extension=fileinfo
   extension=openssl
   upload_max_filesize = 50M
   post_max_size = 55M
   ```

---

## 3. MySQL Verilənlər Bazasının Yaradılması və phpMyAdmin İdxalı

1. Brauzerdə `http://localhost/phpmyadmin` ünvanını açın.
2. **Yeni (New)** düyməsini klikləyib `libra_ai` adlı verilənlər bazası yaradın, müqayisəni (Collation) **`utf8mb4_unicode_ci`** seçin.
3. Yaratdığınız `libra_ai` bazasına daxil olun, **İdxal (Import)** bölməsinə keçin:
   - Əvvəlcə `backend/database/schema.sql` faylını seçib **İcra et (Go)** düyməsini basın.
   - Daha sonra `backend/database/seed.sql` faylını seçib **İcra et (Go)** düyməsini basın.
4. Terminal (CLI) ilə idxal etmək istəsəniz:
   ```bash
   mysql -u root -p < backend/database/schema.sql
   mysql -u root -p libra_ai < backend/database/seed.sql
   ```

> **Qeyd:** `seed.sql` yalnız sistem rollarını (`admin`, `librarian`, `readonly`, `reader`), icazələri, əsas kitab kateqoriyalarını və sistem parametrlərini əlavə edir. Heç bir saxta kitab, oxucu və ya istiqraz məlumatı yaradılmır.

---

## 4. Backend Konfiqurasiyası

1. `backend/.env.example` faylını `backend/.env` adı ilə kopyalayın:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. `backend/.env` faylını öz mühitinizə uyğun redaktə edin:
   ```env
   APP_ENV=development
   APP_DEBUG=false
   APP_URL=http://localhost/libra-ai/backend/public
   FRONTEND_URL=http://localhost:3000
   CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000

   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=libra_ai
   DB_USERNAME=root
   DB_PASSWORD=

   APP_TIMEZONE=Asia/Baku
   ```
   > **Təhlükəsizlik:** İstehsal (Production) mühitində `DB_PASSWORD` mütləq güclü şifrə ilə təyin edilməli və `APP_DEBUG=false` saxlanılmalıdır.

3. Storage qovluqlarının yazıla bilən olduğuna əmin olun (Linux/VPS mühitində):
   ```bash
   chmod -R 750 backend/storage
   ```

---

## 5. İlk Administrator Hesabının Yaradılması

Sistemdə heç bir parol kodda saxlanılmır. İlk administrator hesabını təhlükəsiz CLI skripti ilə yaradın:

```bash
php backend/scripts/create-admin.php admin@ldptm.edu.az "Ad" "Soyad" admin
```
Skript sizdən minimum 8 simvollu şifrəni interaktiv şəkildə soruşacaq və `password_hash()` ilə təhlükəsiz heşləyib MySQL `users` cədvəlinə yazacaqdır.

Digər rollar üçün də eyni skriptdən istifadə edə bilərsiniz:
- Kitabxanaçı: `php backend/scripts/create-admin.php kitabxana@ldptm.edu.az "Ad" "Soyad" librarian`
- Yalnız oxu istifadəçisi: `php backend/scripts/create-admin.php baxish@ldptm.edu.az "Ad" "Soyad" readonly`

---

## 6. Frontend Konfiqurasiyası və İşə Salınması

1. Kök qovluqdakı `.env.local` faylında PHP API ünvanını təyin edin:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost/libra-ai/backend/public/api/v1
   ```
2. Asılılıqları yoxlayın və inkişaf serverini başladın:
   ```bash
   npm install
   npm run dev
   ```
3. Statik istehsal quruluşu (Apache-də Node.js olmadan işlətmək üçün):
   ```bash
   npm run build
   ```
   Bu əmr bütün frontendi statik HTML/JS/CSS faylları şəklində `out/` qovluğuna ixrac edəcək (bura `public/.htaccess` avtomatik daxil edilir).

---

## 7. Production (VPS və cPanel) Yerləşdirməsi

### VPS (Ubuntu/Debian + Apache)
- `out/` qovluğunun məzmununu saytın əsas kökünə (`/var/www/html/kitabxana/`) yerləşdirin.
- `backend/` qovluğunu yerləşdirin və Apache VirtualHost-da `/api/v1` sorğularını `backend/public/index.php`-yə yönləndirin (və ya `backend/public` üçün alt-domen/alias yaradın).
- `APP_ENV=production`, `APP_DEBUG=false`, `HTTPS` (Let's Encrypt SSL) aktiv edin.
- `FRONTEND_URL` və `CORS_ALLOWED_ORIGINS` dəyərlərini real domenə (`https://kitabxana.ldptm.edu.az`) uyğunlaşdırın.

### cPanel (Paylaşılan Hostinq) Məhdudiyyətləri
- cPanel-də adətən daimi Node.js prosesi işlətmək məhduddur və ya əlavə resurs tələb edir. Next.js layihəsi **`output: "export"`** ilə statik ixrac edildiyindən `out/` fayllarını birbaşa `public_html/`-ə yükləyib **Node.js olmadan** işlədə bilərsiniz!
- `backend/` qovluğunu `public_html/api-backend/` və ya `public_html/` daxilində yerləşdirin. `backend/.htaccess`, `backend/config/.htaccess` və `backend/storage/.htaccess` faylları konfiqurasiya, loq və yüklənmiş sənədlərə birbaşa HTTP girişini avtomatik bloklayır.
- cPanel PHP Selector-da **PHP 8.2+** və `pdo_mysql`, `fileinfo`, `mbstring` genişlənmələrinin aktiv olduğundan əmin olun.
- cPanel-də SSH yoxdursa, ilk administrator istifadəçisini yaratmaq üçün müvəqqəti olaraq `backend/.env` daxilində güclü `ADMIN_SETUP_SECRET` təyin edib `POST /api/v1/auth/setup-admin` sorğusu göndərə, sonra isə `ADMIN_SETUP_SECRET`-i boşaldıb silə bilərsiniz.

---

## 8. Köhnə LocalStorage / JSON Məlumatlarının Miqrasiyası

Əgər əvvəlki versiyadan brauzerdə (`libra_ai_books_v1`, `libra_ai_copies_v1`, `libra_ai_readers_v1`, `libra_ai_loans_v1`, `libra_ai_reservations_v1`, `libra_ai_digital_resources_v1`, `libra_ai_sync_logs_v1`) məlumatlar qalıbsa:
1. `/admin` səhifəsindən Administrator kimi daxil olun.
2. Yuxarı paneldə sağ küncdə profil menyusundan **"Sinxronizasiya və Miqrasiya"** pəncərəsini açın.
3. Əvvəlcə **"Brauzer Məlumatını İxrac Et"** düyməsi ilə JSON ehtiyat nüsxəsi saxlayın.
4. **"MySQL-ə Miqrasiya Et"** (və ya **"JSON Fayldan İdxal Et"**) düyməsini sıxın. Sistem bütün əməliyyatı MySQL tranzaksiyası daxilində icra edəcək, ID-ləri qoruyacaq, dublikatları ötürəcək və miqrasiya hesabatını göstərəcək.
5. Verilənlər bazasında məlumatlar təsdiqləndikdən sonra istəsəniz **"Brauzer Keşini Təmizlə"** düyməsini sıxa bilərsiniz.

---

## 9. Verilənlər Bazasının Ehtiyat Nüsxəsi (Backup) və Bərpa

**Backup (Ehtiyat nüsxə):**
```bash
mysqldump -u root -p --single-transaction --routines --triggers libra_ai > libra_ai_backup_$(date +%F).sql
```
Həmçinin `backend/storage/documents/` qovluğunu mütəmadi arxivləyin.

**Bərpa (Restore):**
```bash
mysql -u root -p libra_ai < libra_ai_backup_2026-12-03.sql
```

---

## 10. Tez-tez Rast Gəlinən Xətalar və Həlləri

| Xəta | Səbəb | Həll |
|---|---|---|
| `404 Not Found` bütün API sorğularında | Apache `mod_rewrite` aktiv deyil və ya `AllowOverride None` qalıb | `httpd.conf`-da `mod_rewrite` aktiv edin və `AllowOverride All` yazın |
| `401 Unauthorized` düzgün tokenlə | Apache `Authorization` başlığını PHP-yə ötürmür | `backend/public/.htaccess` içində `RewriteRule .* - [E=HTTP_AUTHORIZATION:%{HTTP:Authorization}]` sətrinin işlədiyini yoxlayın |
| `CORS` xətası brauzerdə | `FRONTEND_URL` / `CORS_ALLOWED_ORIGINS` frontend ünvanı ilə uyğun deyil | `backend/.env`-də dəqiq origin-i (`http://localhost:3000`) əlavə edin |
| `503 Verilənlər bazası ilə bağlantı qurulmadı` | MySQL işləmir və ya `.env` DB məlumatları yanlışdır | MySQL xidmətini başladın, `DB_HOST`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` yoxlayın |
| Böyük PDF fayl yüklənmir | PHP `upload_max_filesize` və ya `post_max_size` kiçikdir | `php.ini`-də hər ikisini `50M` / `55M` edin |

---

## 11. REST API Endpoint Sənədləşdirilməsi (`/api/v1/`)

Bütün cavablar standart JSON formatındadır:
```json
{ "success": true, "message": "Əməliyyat uğurla tamamlandı", "data": {} }
```

### Autentifikasiya
- `POST /api/v1/auth/login` — Əməkdaş (Admin / Kitabxanaçı / Yalnız oxu) girişi
- `POST /api/v1/auth/reader/login` — Oxucu girişi
- `POST /api/v1/auth/register` — Yeni oxucu qeydiyyatı (`pending` statusu ilə)
- `POST /api/v1/auth/logout` — Əməkdaş çıxışı
- `POST /api/v1/auth/reader/logout` — Oxucu çıxışı
- `GET  /api/v1/auth/me` — Cari sessiya və icazə məlumatları
- `POST /api/v1/auth/setup-admin` — İlk admin yaratma (`ADMIN_SETUP_SECRET` tələb olunur)

### İdarəetmə Paneli və Sistem
- `GET  /api/v1/health` — PHP API və MySQL canlı bağlantı yoxlanışı
- `GET  /api/v1/dashboard` — Real DB statistikaları, qrafiklər, xəbərdarlıqlar
- `GET  /api/v1/activity-logs` — Fəaliyyət jurnalı
- `GET  /api/v1/sync/status` — Sinxronizasiya vəziyyəti və son loglar
- `POST /api/v1/sync` — Manual sinxronizasiya təsdiqi
- `POST /api/v1/assistant/ask` — LIBRA AI fond axtarış köməkçisi
- `GET  /api/v1/migration/export` — Admin: Bütün DB-nin JSON ixracı
- `POST /api/v1/migration/import` — Admin: Tranzaksiya ilə JSON idxalı

### Kitablar və Nüsxələr
- `GET    /api/v1/books` — Axtarış və filtrlərlə kitab siyahısı
- `POST   /api/v1/books` — Yeni kitab + avtomatik fiziki nüsxələr (tranzaksiya)
- `GET    /api/v1/books/{id}` — Kitab detalı və nüsxələri
- `PUT    /api/v1/books/{id}` — Kitabın redaktəsi
- `DELETE /api/v1/books/{id}` — Təhlükəsiz silmə / arxivləşdirmə (`?archive=1`)
- `GET    /api/v1/copies` — Fiziki nüsxələr siyahısı
- `POST   /api/v1/copies` — Yeni fiziki nüsxə əlavəsi
- `PUT    /api/v1/copies/{id}` — Nüsxə redaktəsi
- `DELETE /api/v1/copies/{id}` — Nüsxənin silinməsi

### Oxucular, Dövriyyə və Rezervasiyalar
- `GET    /api/v1/readers` — Oxucu siyahısı
- `POST   /api/v1/readers` — Yeni oxucu yaratma
- `GET    /api/v1/readers/{id}` — Oxucu profili və istiqraz tarixçəsi
- `PUT    /api/v1/readers/{id}` — Oxucu yeniləmə / təsdiq / blok
- `DELETE /api/v1/readers/{id}` — Təhlükəsiz oxucu silinməsi
- `GET    /api/v1/loans` — Dövriyyə siyahısı
- `POST   /api/v1/loans/issue` — Kitab verilməsi (row lock + tranzaksiya)
- `POST   /api/v1/loans/return` — Kitab qaytarılması (tranzaksiya)
- `GET    /api/v1/reservations` — Rezervasiyalar siyahısı
- `POST   /api/v1/reservations` — Yeni rezervasiya
- `PATCH  /api/v1/reservations/{id}/status` — Nüsxə təxsisi / ləğv / tamamlama

### Oxucu Portalı (Öz-xidmət)
- `GET /api/v1/reader/profile` — Daxil olmuş oxucunun profili
- `GET /api/v1/reader/loans` — Oxucunun öz kitabları
- `GET /api/v1/reader/reservations` — Oxucunun öz rezervasiyaları

### E-Kitabxana, İnventar və Hesabatlar
- `GET    /api/v1/digital-resources` — Rəqəmsal resurslar
- `POST   /api/v1/digital-resources` — Fayl yükləmə (`multipart/form-data`) və ya xarici URL
- `PUT    /api/v1/digital-resources/{id}` — Resurs redaktəsi
- `DELETE /api/v1/digital-resources/{id}` — Resurs və lokal faylın silinməsi
- `GET    /api/v1/digital-resources/{id}/download` — Təhlükəsiz fayl endirmə / PDF önizləmə (`?inline=1`)
- `GET    /api/v1/inventory` — İnventar siyahısı və statistikası
- `POST   /api/v1/inventory/verify` — İnventar / barkod yoxlanışı (tranzaksiya)
- `GET    /api/v1/inventory/history` — Audit tarixçəsi
- `GET    /api/v1/reports` — Tarix aralığına görə real hesabatlar
- `GET    /api/v1/reports/export` — Excel uyğun UTF-8 BOM CSV ixracı
