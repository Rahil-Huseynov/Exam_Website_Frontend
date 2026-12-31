import { expect, type Page } from "@playwright/test"
import { apiCreateExam, apiCreateStudent, apiGet, apiLogin, apiPost, env, test, tr, uiLogin, unreadableTexts, uniqueEmail, useDarkTheme } from "./helpers"

const openAdmin = async (page: Page, email = env.adminEmail, password = env.adminPassword) => {
  await uiLogin(page, email, password)
  await page.goto("/az/admin")
  await expect(page.getByRole("tab", { name: tr("manageExams") })).toBeVisible()
}
const openTab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click()

const SUPER_ONLY = [tr("manageUniversities"), tr("manageSubjects"), tr("users.title"), tr("adminsTitle"), tr("balance"), tr("logsTitle"), tr("settings")]
const SHARED = [tr("manageExams"), tr("teacher.moderation.tab"), tr("resultsTitle"), tr("teacher.admin.tab"), tr("news"), tr("pdf.title"), tr("pdfcreator")]

/** Opens every tab and collects script errors and unreadable texts. */
async function tour(page: Page, names: string[], dark = false) {
  const problems: string[] = []
  page.on("pageerror", (e) => problems.push(e.message))
  for (const name of names) {
    await openTab(page, name)
    await page.waitForLoadState("networkidle")
    await expect(page.locator("[role=tabpanel][data-state=active]"), name).not.toBeEmpty()
    if (dark) problems.push(...(await unreadableTexts(page)).map((x) => `${name}: ${x}`))
  }
  return problems
}

test("a superadmin can open every tab, in dark mode too", async ({ page }) => {
  test.setTimeout(180_000)
  await useDarkTheme(page)
  await openAdmin(page)
  const problems = await tour(page, [...SHARED, ...SUPER_ONLY], true)
  // The "Draft" badge is covered by the known issue below.
  expect(problems.filter((p) => !p.endsWith('"Draft"'))).toEqual([])
})

// Known issue: in dark mode the text of the "Draft" badge in the news list has no contrast.
test("known issue: the draft badge is unreadable in dark mode", async ({ page, request }) => {
  const boss = await apiLogin(request, env.adminEmail, env.adminPassword)
  await apiPost(request, boss, "/news/admin", { titleAz: `Draft ${Date.now()}`, contentAz: "Mətn", isPublished: false })
  await useDarkTheme(page)
  await openAdmin(page)
  await openTab(page, tr("news"))
  await expect(page.getByText(tr("adminNewsStatusDraft"), { exact: true }).first()).toBeVisible()
  test.fail()
  expect(await unreadableTexts(page)).toEqual([])
})

test("an admin does not see superadmin tabs", async ({ page, request }) => {
  const boss = await apiLogin(request, env.adminEmail, env.adminPassword)
  const email = uniqueEmail("admin")
  await apiPost(request, boss, "/auth/admin/signup", { email, password: "Passw0rd!", firstName: "Yeni", lastName: "Admin", role: "admin" })
  await openAdmin(page, email, "Passw0rd!")
  for (const name of SUPER_ONLY) await expect(page.getByRole("tab", { name, exact: true })).toHaveCount(0)
  expect(await tour(page, SHARED)).toEqual([])
})

test("a student is sent away from the admin panel", async ({ page, request, mail }) => {
  const student = await apiCreateStudent(request, mail)
  await uiLogin(page, student.email, student.password)
  await page.goto("/az/admin")
  await expect(page).toHaveURL(/\/az\/dashboard/)
})

test("universities and subjects are created in the panel", async ({ page }) => {
  await openAdmin(page)
  const stamp = Date.now()
  await openTab(page, tr("manageUniversities"))
  await page.getByPlaceholder(tr("universities.ui.ph_az")).fill(`Uni AZ ${stamp}`)
  await page.getByPlaceholder(tr("universities.ui.ph_en")).fill(`Uni EN ${stamp}`)
  await page.getByPlaceholder(tr("universities.ui.ph_ru")).fill(`Uni RU ${stamp}`)
  await page.getByRole("button", { name: tr("add"), exact: true }).click()
  await expect(page.getByText(`Uni AZ ${stamp}`).first()).toBeVisible()

  await openTab(page, tr("manageSubjects"))
  await page.locator("#subj-az").fill(`Sub AZ ${stamp}`)
  await page.locator("#subj-en").fill(`Sub EN ${stamp}`)
  await page.locator("#subj-ru").fill(`Sub RU ${stamp}`)
  await page.getByRole("button", { name: tr("add"), exact: true }).click()
  await expect(page.getByText(`Sub AZ ${stamp}`).first()).toBeVisible()
})

test("news is created, published and deleted in the panel", async ({ page }) => {
  await openAdmin(page)
  page.on("dialog", (d) => d.accept())
  const title = `Panel xəbəri ${Date.now()}`
  await openTab(page, tr("news"))
  await page.getByRole("button", { name: tr("adminNewsNew") }).click()
  await page.getByPlaceholder(`${tr("adminNewsTitlePlaceholder")} AZ`).fill(title)
  await page.getByPlaceholder(`${tr("adminNewsContentPlaceholder")} AZ...`).fill("Paneldən yaradılan mətn")
  await page.getByRole("button", { name: tr("adminNewsPublished"), exact: true }).click()
  await page.getByRole("button", { name: tr("save"), exact: true }).click()
  await expect(page.getByText(title)).toBeVisible()

  const visitor = await page.context().newPage()
  await visitor.goto("/az/news")
  await expect(visitor.getByText(title)).toBeVisible()

  const search = page.getByPlaceholder(tr("adminNewsSearchPlaceholder"))
  await search.fill(title)
  await page.getByRole("button", { name: tr("adminNewsDelete") }).click()
  await expect(page.getByText(title)).toHaveCount(0)
  await visitor.reload()
  await visitor.waitForLoadState("networkidle")
  await expect(visitor.getByText(title)).toHaveCount(0)
})

test("a student's balance is topped up by public id", async ({ page, request, mail }) => {
  const student = await apiCreateStudent(request, mail)
  await openAdmin(page)
  await openTab(page, tr("balance"))
  await page.getByPlaceholder("U-12345678").fill(student.publicId)
  await page.getByRole("button", { name: tr("search"), exact: true }).click()
  await expect(page.getByText(student.email).first()).toBeVisible()
  await page.getByPlaceholder("5", { exact: true }).fill("7")
  await page.getByRole("button", { name: tr("topUpBtn") }).click()
  await expect.poll(async () => Number((await apiGet(request, student.token, "/auth/me")).balance)).toBe(7)
})

test("a new admin is created in the panel and can log in", async ({ page, request }) => {
  await openAdmin(page)
  await openTab(page, tr("adminsTitle"))
  const email = uniqueEmail("panel")
  await page.getByPlaceholder("admin@mail.com").fill(email)
  await page.locator("[role=tabpanel][data-state=active] input[type=password]").first().fill("Passw0rd!")
  const names = page.locator("[role=tabpanel][data-state=active] input:not([type]), [role=tabpanel][data-state=active] input[type=text]")
  await names.nth(1).fill("Panel")
  await names.nth(2).fill("Admin")
  await page.getByRole("button", { name: tr("createAdmin") }).click()
  await expect(page.getByText(email).first()).toBeVisible()
  await apiLogin(request, email, "Passw0rd!")
})

test("users, results and logs list what happened", async ({ page, request, mail }) => {
  const boss = await apiLogin(request, env.adminEmail, env.adminPassword)
  const student = await apiCreateStudent(request, mail)
  await apiCreateExam(request, boss)
  await openAdmin(page)
  await openTab(page, tr("users.title"))
  await page.getByPlaceholder(tr("users.searchPlaceholder")).fill(student.email)
  await expect(page.getByText(student.email).first()).toBeVisible()
  await openTab(page, tr("logsTitle"))
  await expect(page.locator("[role=tabpanel][data-state=active]")).toContainText("/api/")
})

const maintenanceSwitch = async (page: Page) => {
  await openTab(page, tr("settings"))
  const panel = page.locator("[role=tabpanel][data-state=active]")
  const box = panel.locator("input[type=checkbox]")
  await expect(box).toBeEnabled()
  return { box, press: () => panel.locator("label").click() }
}

test("maintenance mode can be switched on and off, the admin panel stays open", async ({ page }) => {
  await openAdmin(page)
  let { box, press } = await maintenanceSwitch(page)
  await expect(box).not.toBeChecked()
  try {
    await press()
    await expect(box).toBeChecked()
    await page.reload()
    await expect(page).toHaveURL(/\/az\/admin/)
    ;({ box, press } = await maintenanceSwitch(page))
    await expect(box).toBeChecked()
  } finally {
    await expect(box).toBeEnabled()
    if (await box.isChecked()) await press()
    await expect(box).not.toBeChecked()
  }
})

// Known issue: proxy.ts asks the API for the state without the x-api-key header, gets 401
// and treats it as "not in maintenance". Visitors are never redirected.
test("known issue: maintenance mode does not close the site to visitors", async ({ page, request }) => {
  const boss = await apiLogin(request, env.adminEmail, env.adminPassword)
  const set = (enabled: boolean) => apiPost(request, boss, "/feature", { key: "maintenance", enabled })
  await set(true)
  try {
    test.fail()
    await page.goto("/az/about")
    await expect(page).toHaveURL(/\/az\/maintenance/, { timeout: 5_000 })
  } finally {
    await set(false)
  }
})
