# Testlər

## Unit testlər

```bash
npm ci
npm test
```

## Brauzer testləri (Playwright)

**Yalnız test mühitində işlədin:** testlər universitet, fənn, müəllim və imtahan yaradır.
`imtahanver.net` ünvanında işə düşmür.

Lazımdır: test bazası ilə işləyən backend (3002) və bu frontend (3000, `npm run build && npm start`).

```bash
npx playwright install chromium   # bir dəfə

E2E_API_URL=http://localhost:3002/api \
E2E_API_KEY=<backend API_KEY> \
E2E_ADMIN_EMAIL=<superadmin e-poçtu> \
E2E_ADMIN_PASSWORD=<şifrə> \
npm run test:e2e
```

Backend-in `.env` faylında xarici xidmətlər yerli əvəzedicilərə yönəlməlidir (testlər onları özü işə salır).
Real SMTP və Epoint istifadə olunmamalıdır:

```
SMTP_HOST=localhost
SMTP_PORT=2525
SMTP_USER=noreply@example.com
SMTP_PASS=e2e
CONTACT_TO_EMAIL=support@example.com
EPOINT_PUBLIC_KEY=x
EPOINT_PRIVATE_KEY=x
EPOINT_REQUEST_URL=http://localhost:4010/request
EPOINT_GET_STATUS_URL=http://localhost:4010/status
FRONTEND_URL=http://localhost:3000
```

Portları dəyişsəniz `E2E_SMTP_PORT` və `E2E_EPOINT_PORT` verin.

Ünvan fərqlidirsə `E2E_BASE_URL` verin. Frontend `NEXT_PUBLIC_API_URL` ilə eyni backend-ə baxmalıdır.
Testləri dəqiqədə bir neçə dəfə ardıcıl işlətsəniz, backend-in sorğu limiti (120/dəqiqə) onları saxlaya bilər.

## Nə yoxlanılır

| Fayl | Əhatə |
|---|---|
| `tests/unit/` | API klienti, dil yönləndirməsi, maintenance, PDF-dən sual oxuma, HTML təmizləmə, i18n, köməkçi funksiyalar |
| `tests/e2e/public.spec.ts` | açıq səhifələr 3 dildə və dark mode-da, əlaqə forması, xəbərlər |
| `tests/e2e/auth.spec.ts` | qeydiyyat, email təsdiqi, giriş, şifrə bərpası |
| `tests/e2e/student.spec.ts` | imtahan alışı və keçirilməsi, nəticələr, balans, profil |
| `tests/e2e/admin.spec.ts` | admin panelin tabları, universitet, fənn, xəbər, balans, admin yaratma |
| `tests/e2e/teacher-flow.spec.ts` | müəllim axını |

Əhatə olunmayanlar: PDF-dən şəkil kəsmə və OCR (`lib/pdf-read.ts`), PDF yaratma və çevirmə alətlərinin
işləməsi, real ödəniş səhifəsi və Android tətbiqi.

## Mövcud xətalar (known issue)

Adında "known issue" olan testlər tətbiqdəki mövcud xətaları sənədləşdirir. Xəta qaldıqca "keçir",
düzəldiləndə uğursuz olur. Onda `test.fail()` (unit testdə `it.fails`) silinməlidir.
