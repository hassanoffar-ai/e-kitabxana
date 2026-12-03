# LIBRA AI – Peşə Kitabxanası İdarəetmə Sistemi

**Lənkəran Dövlət Peşə Təhsil Mərkəzi** üçün hazırlanmış kitabxana idarəetmə sistemi (Next.js 14 Frontend + müstəqil PHP 8.2+ & MySQL REST API Backend).

## Arxitektura
- **Frontend:** Next.js 14, React, TypeScript, Tailwind CSS, Lucide React, Recharts (`output: "export"` statik ixrac dəstəyi ilə)
- **Backend:** Native PHP 8.2+ (MVC arxitekturası, PDO, MySQL 8+ / MariaDB, InnoDB `utf8mb4`) — `backend/` qovluğunda yerləşir.

## Sürətli Başlanğıc
Bütün quraşdırma, phpMyAdmin idxalı, XAMPP/Apache/VPS/cPanel təlimatları və API sənədləşdirilməsi üçün [backend/README.md](backend/README.md) faylına baxın.

```bash
# 1. Verilənlər bazası sxemini və ilkin meta-verilənləri idxal edin:
#    backend/database/schema.sql və backend/database/seed.sql

# 2. Backend konfiqurasiyasını yaradın:
cp backend/.env.example backend/.env

# 3. İlk administrator hesabını yaradın:
php backend/scripts/create-admin.php admin@ldptm.edu.az "Admin" "Kitabxanaçı" admin

# 4. Frontend-i işə salın və ya statik quruluş hazırlayın:
npm install
npm run dev
npm run build
```
