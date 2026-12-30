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

Ünvan fərqlidirsə `E2E_BASE_URL` verin. Frontend `NEXT_PUBLIC_API_URL` ilə eyni backend-ə baxmalıdır.
Testləri dəqiqədə bir neçə dəfə ardıcıl işlətsəniz, backend-in sorğu limiti (120/dəqiqə) onları saxlaya bilər.
