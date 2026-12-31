/**
 * Browser tests of the teacher feature against a running frontend and backend.
 * They CREATE data (university, teacher, exam), so run them on a test database only. See TESTING.md.
 */
import { expect, type Page } from "@playwright/test"
import { translations } from "../../lib/i18n"
import {
  apiLogin, apiPost, apiRegisterTeacher, env, test, uiLogin, unreadableTexts, useDarkTheme,
} from "./helpers"

const t = translations.az as Record<string, string>
const run = Date.now().toString(36).toUpperCase()
const names = {
  university: `E2E Univ ${run}`,
  subject: `E2E Fenn ${run}`,
  exam: `E2E Imtahan ${run}`,
  teacher: { email: `teacher.${run.toLowerCase()}@example.com`, password: "Teacher123" },
  author: "Testmuellim Ehedov",
}

test.describe.configure({ mode: "serial" })

test.beforeAll(async ({ request, baseURL }) => {
  if (/imtahanver\.net/i.test(`${baseURL} ${env.api}`)) throw new Error("Never run these tests against production")
  if (!env.adminEmail || !env.adminPassword) throw new Error("Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD")
  const admin = await apiLogin(request, env.adminEmail, env.adminPassword)
  await apiPost(request, admin, "/questions/university", { name: names.university })
  await apiPost(request, admin, "/questions/subject", { name: names.subject })
  await apiRegisterTeacher(request, admin, {
    ...names.teacher,
    firstName: "Testmuellim",
    lastName: "Ehedov",
    fin: run.slice(-7).padStart(7, "0"),
    idSerial: "AA1234567",
    phone: "+994501234567",
    bankCard: "4111111111111111",
  })
})

const pick = async (page: Page, label: string, option: string) => {
  await page.getByRole("combobox").filter({ hasText: label }).click()
  await page.getByRole("option", { name: option }).click()
}

test("a visitor cannot open the teacher panel", async ({ page }) => {
  await page.goto("/az/teacher")
  await expect(page).not.toHaveURL(/\/teacher/)
})

test("a teacher creates an exam and sends it for review", async ({ page }) => {
  await uiLogin(page, names.teacher.email, names.teacher.password)
  await expect(page).toHaveURL(/\/az\/teacher$/)

  await page.goto("/az/teacher/exams/new")
  await page.locator("#title").fill(names.exam)
  await page.locator("#price").fill("7")
  await page.locator("#questionCount").fill("1")
  await pick(page, t.examtype, names.university)
  await pick(page, t.subject, names.subject)
  await page.getByRole("button", { name: t.createExam, exact: true }).click()
  await expect(page).toHaveURL(/\/teacher\/exams\/(?!new)[\w-]+$/)

  await page.getByRole("button", { name: t["teacher.q.add"] }).click()
  const editors = page.locator("main textarea")
  await editors.nth(0).fill("2 + 2 = ?")
  await editors.nth(1).fill("4")
  await editors.nth(2).fill("5")
  await page.locator('input[name="correct-option"]').first().check()
  await page.getByRole("button", { name: t.save, exact: true }).last().click()
  await expect(page.getByText(`${t.questions} (1)`)).toBeVisible()

  await page.getByRole("button", { name: t["teacher.exam.submit"] }).click()
  await expect(page.getByText(t["teacher.exam.locked"])).toBeVisible()
})

test("an admin approves it and it appears publicly with its author", async ({ page }) => {
  await uiLogin(page, env.adminEmail, env.adminPassword)
  await expect(page).toHaveURL(/\/az\/admin/)
  await page.getByRole("tab", { name: t["teacher.moderation.tab"] }).click()
  await expect(page.getByText(names.exam)).toBeVisible()
  // exact: the review button must not also match the "in review" filter
  const card = page.locator("div.border").filter({ hasText: names.exam })
    .filter({ has: page.getByRole("button", { name: t["teacher.moderation.review"], exact: true }) })
    .last()
  await card.getByRole("button", { name: t["teacher.moderation.review"], exact: true }).click()
  await page.getByRole("dialog").getByRole("button", { name: t["teacher.moderation.approve"], exact: true }).click()
  await expect(page.getByRole("dialog")).toBeHidden()

  await page.goto("/az/exams")
  await expect(page.getByText(names.exam)).toBeVisible()
  await expect(page.getByText(names.author).first()).toBeVisible()
})

test("teacher pages are readable in dark mode", async ({ page }) => {
  await useDarkTheme(page)
  await uiLogin(page, names.teacher.email, names.teacher.password)
  for (const path of ["/az/teacher", "/az/teacher/exams", "/az/teacher/exams/new", "/az/teacher/earnings"]) {
    await page.goto(path)
    await expect(page.locator("main")).toBeVisible()
    await page.waitForLoadState("networkidle")
    await expect(page.locator("html")).toHaveClass(/dark/)
    expect(await unreadableTexts(page), path).toEqual([])
  }
})

test("admin tabs are readable in dark mode", async ({ page }) => {
  await useDarkTheme(page)
  await uiLogin(page, env.adminEmail, env.adminPassword)
  await expect(page.getByRole("tab").first()).toBeVisible()
  const count = await page.getByRole("tab").count()
  expect(count).toBeGreaterThan(5)
  for (let i = 0; i < count; i++) {
    const tab = page.getByRole("tab").nth(i)
    const name = (await tab.textContent()) ?? String(i)
    await tab.click()
    await page.waitForLoadState("networkidle")
    // The "Draft" news badge is a known issue with its own test in admin.spec.ts.
    expect((await unreadableTexts(page)).filter((p) => !p.endsWith('"Draft"')), name).toEqual([])
  }
})
