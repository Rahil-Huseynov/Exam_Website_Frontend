# Tests

## Unit tests

```bash
npm ci
npm test
```

## Browser tests (Playwright)

**Run them in a test environment only:** the tests create universities, subjects, teachers and exams.
They do not run against `imtahanver.net`.

You need a backend connected to a test database (port 3002) and this frontend (port 3000, `npm run build && npm start`).

```bash
npx playwright install chromium   # once

E2E_API_URL=http://localhost:3002/api \
E2E_API_KEY=<backend API_KEY> \
E2E_ADMIN_EMAIL=<superadmin email> \
E2E_ADMIN_PASSWORD=<password> \
npm run test:e2e
```

The backend `.env` must point external services to local stand-ins (the tests start them).
Do not use the real SMTP server or Epoint:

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

If you change the ports, set `E2E_SMTP_PORT` and `E2E_EPOINT_PORT`.

If the frontend runs at another address, set `E2E_BASE_URL`. Its `NEXT_PUBLIC_API_URL` must point to the same backend.
Running the tests several times within a minute may hit the backend rate limit (120 requests per minute).

## What is covered

| File | Coverage |
|---|---|
| `tests/unit/` | API client, language routing, maintenance, reading questions from PDF, HTML sanitising, i18n, helpers |
| `tests/e2e/public.spec.ts` | public pages in 3 languages and in dark mode, contact form, news |
| `tests/e2e/auth.spec.ts` | registration, email verification, login, password reset |
| `tests/e2e/student.spec.ts` | buying and taking an exam, results, balance, profile |
| `tests/e2e/admin.spec.ts` | admin panel tabs, universities, subjects, news, balance, creating admins |
| `tests/e2e/teacher-flow.spec.ts` | teacher flow |

Not covered: image cropping and OCR from PDF (`lib/pdf-read.ts`), the PDF creation and conversion tools,
the real payment page and the Android app.

## Known issues

Tests with "known issue" in their name document defects that exist in the application. They pass while the
defect is there and fail once it is fixed. Then remove `test.fail()` (`it.fails` in unit tests).
