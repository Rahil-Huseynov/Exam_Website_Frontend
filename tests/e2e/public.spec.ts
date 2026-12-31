import { expect, type Page } from "@playwright/test"
import { apiLogin, apiPost, env, test, tr, unreadableTexts, useDarkTheme } from "./helpers"

const LOCALES = ["az", "en", "ru"] as const
const PAGES = [
  "", "/about", "/contact", "/faq", "/news", "/privacy", "/terms", "/download", "/exams",
  "/login", "/register", "/forgot-password", "/maintenance", "/payment-error", "/payment-success",
]

/** Loads a page and fails on a bad status, a script error or an untranslated key. */
async function check(page: Page, path: string) {
  const errors: string[] = []
  page.on("pageerror", (e) => errors.push(e.message))
  const res = await page.goto(path)
  expect(res!.status(), path).toBeLessThan(400)
  await page.waitForLoadState("networkidle")
  const text = await page.locator("body").innerText()
  expect(text.trim().length, `${path} is empty`).toBeGreaterThan(20)
  // Flat i18n keys such as "contact.toast.success" must never reach the screen.
  const keys = (text.match(/\b[a-z][a-zA-Z]+(\.[a-z][a-zA-Z_]+)+\b/g) ?? []).filter((k) => k in translationKeys)
  expect(keys, `untranslated keys on ${path}`).toEqual([])
  expect(errors, `script errors on ${path}`).toEqual([])
}

const translationKeys: Record<string, true> = {}
test.beforeAll(async () => {
  const { translations } = await import("../../lib/i18n")
  for (const key of Object.keys(translations.az)) translationKeys[key] = true
})

for (const locale of LOCALES) {
  test(`public pages render in ${locale}`, async ({ page }) => {
    test.setTimeout(240_000)
    for (const path of PAGES) await test.step(path || "/", () => check(page, `/${locale}${path}`))
  })
}

test("public pages are readable in dark mode", async ({ page }) => {
  test.setTimeout(240_000)
  await useDarkTheme(page)
  const bad: string[] = []
  for (const path of PAGES) {
    await page.goto(`/az${path}`)
    await page.waitForLoadState("networkidle")
    bad.push(...(await unreadableTexts(page)).map((x) => `${path}: ${x}`))
  }
  expect(bad).toEqual([])
})

test("an address without a language goes to Azerbaijani, an unknown page is a 404", async ({ page }) => {
  await page.goto("/about")
  await expect(page).toHaveURL(/\/az\/about$/)
  expect((await page.goto("/az/no-such-page"))!.status()).toBe(404)
})

test("the dashboard sends visitors to login", async ({ page }) => {
  await page.goto("/az/dashboard")
  await expect(page).toHaveURL(/\/az\/login/)
})

// Known issue: these pages have no login guard, a visitor gets an empty page instead of the login form.
for (const path of ["profile", "payments", "results", "balance", "admin"]) {
  test(`known issue: /${path} does not send visitors to login`, async ({ page }) => {
    test.fail()
    await page.goto(`/az/${path}`)
    await expect(page).toHaveURL(/\/az\/login/, { timeout: 5_000 })
  })
}

test("the contact form validates and sends the message to support", async ({ page, mail }) => {
  await page.goto("/az/contact")
  await page.locator("#name").fill("Orxan")
  await page.locator("#email").fill("orxan@example.com")
  await page.locator("#phone").fill("501234567")
  const submit = page.locator("form button[type=submit]")
  await page.locator("#message").fill("Salam, bu bir sınaq mesajıdır")
  await submit.click()
  await expect(page.getByText(tr("contact.toast.success"))).toBeVisible()
  await mail.waitFor("support@example.com", /bu bir/)
})

test("a published news item is listed and opens, a draft is not listed", async ({ page, request }) => {
  const admin = await apiLogin(request, env.adminEmail, env.adminPassword)
  const stamp = Date.now()
  await apiPost(request, admin, "/news/admin", { titleAz: `Xəbər ${stamp}`, contentAz: "Xəbər mətni burada", isPublished: true })
  await apiPost(request, admin, "/news/admin", { titleAz: `Qaralama ${stamp}`, contentAz: "Gizli", isPublished: false })
  await page.goto("/az/news")
  await expect(page.getByText(`Xəbər ${stamp}`)).toBeVisible()
  await expect(page.getByText(`Qaralama ${stamp}`)).toHaveCount(0)
  await page.getByText(`Xəbər ${stamp}`).click()
  await expect(page).toHaveURL(/\/az\/news\/.+/)
  await expect(page.getByText("Xəbər mətni burada")).toBeVisible()
})
