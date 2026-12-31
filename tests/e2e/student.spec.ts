import { expect, type Page } from "@playwright/test"
import { apiCreateExam, apiCreateStudent, apiGet, apiLogin, apiPost, env, test, tr, uiLogin, unreadableTexts, useDarkTheme } from "./helpers"

async function seed({ request, mail }: any, balance = 10, exam: { price?: number; type?: string } = {}) {
  const admin = await apiLogin(request, env.adminEmail, env.adminPassword)
  const student = await apiCreateStudent(request, mail)
  if (balance) await apiPost(request, admin, "/auth/admin/topup-by-publicid", { publicId: student.publicId, amount: balance })
  return { admin, student, exam: await apiCreateExam(request, admin, exam) }
}

async function startExam(page: Page, examId: string) {
  await page.goto(`/az/exams/${examId}`)
  await page.getByRole("button", { name: tr("startExam") }).click()
  await expect(page).toHaveURL(/\/exam-token\//)
}

const balance = async (request: any, token: string) => Number((await apiGet(request, token, "/auth/me")).balance)

test("a student finds an exam, buys it, answers and sees the result", async ({ page, request, mail }) => {
  const { student, exam } = await seed({ request, mail })
  await uiLogin(page, student.email, student.password)
  page.on("dialog", (d) => d.accept())

  await page.goto("/az/exams")
  await expect(page.getByText(exam.title).first()).toBeVisible()
  await startExam(page, exam.id)
  expect(await balance(request, student.token)).toBe(8)

  // One right and one wrong answer.
  await expect(page.getByText(`Sual 1 (${exam.suffix})`)).toBeVisible()
  await page.getByRole("button", { name: "Düzgün" }).click()
  await expect(page.getByText(tr("examRunner.badge.selected"), { exact: true })).toBeVisible()
  await page.getByRole("button", { name: tr("examRunner.ui.next"), exact: true }).click()
  await expect(page.getByText(`Sual 2 (${exam.suffix})`)).toBeVisible()
  await page.getByRole("button", { name: "Səhv" }).click()
  await page.getByRole("button", { name: tr("examRunner.ui.finish_exam") }).first().click()

  await expect(page.getByText(tr("examRunner.result.title"), { exact: true })).toBeVisible()
  await expect(page.getByText(tr("examRunner.ui.correct_answer"))).toBeVisible()

  await page.goto("/az/results")
  await expect(page.getByText(exam.title).first()).toBeVisible()
  await page.goto("/az/payments")
  await expect(page.getByText(exam.title).first()).toBeVisible()
  await page.goto("/az/dashboard")
  await expect(page.locator("body")).not.toContainText("undefined")
})

test("reloading during an exam keeps the answer and does not charge again", async ({ page, request, mail }) => {
  const { student, exam } = await seed({ request, mail })
  await uiLogin(page, student.email, student.password)
  page.on("dialog", (d) => d.accept())
  await startExam(page, exam.id)
  await page.getByRole("button", { name: "Düzgün" }).click()
  await expect(page.getByText(tr("examRunner.badge.selected"), { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText(tr("examRunner.badge.selected"), { exact: true })).toBeVisible()
  expect(await balance(request, student.token)).toBe(8)
})

test("without enough balance the exam does not start", async ({ page, request, mail }) => {
  const { student, exam } = await seed({ request, mail }, 0)
  await uiLogin(page, student.email, student.password)
  await page.goto(`/az/exams/${exam.id}`)
  await page.getByRole("button", { name: tr("startExam") }).click()
  await expect(page.locator(".Toastify__toast--error").first()).toBeVisible()
  await expect(page).toHaveURL(new RegExp(`/exams/${exam.id}$`))
})

test("a written answer can be saved and the exam finished", async ({ page, request, mail }) => {
  const { student, exam } = await seed({ request, mail }, 10, { type: "WRITING" })
  await uiLogin(page, student.email, student.password)
  page.on("dialog", (d) => d.accept())
  await startExam(page, exam.id)
  await expect(page.getByText(`Sual 1 (${exam.suffix})`)).toBeVisible()
  await page.locator("textarea").first().fill("Mənim cavabım")
  await page.getByRole("button", { name: tr("examRunner.ui.save_answer") }).click()
  await expect(page.getByText(tr("examRunner.toast.answer_saved"))).toBeVisible()
  const finish = page.getByRole("button", { name: tr("examRunner.ui.finish_exam") }).first()
  await page.getByRole("button", { name: tr("examRunner.ui.next"), exact: true }).click()

  // Every written question has to be answered before the exam can be finished.
  await finish.click()
  await expect(page.locator(".Toastify__toast--error").first()).toBeVisible()
  await expect(page).toHaveURL(/\/exam-token\//)

  await page.locator("textarea").first().fill("İkinci cavabım")
  await finish.click()
  await expect(page).toHaveURL(/\/results$/)
  await expect(page.getByText(exam.title).first()).toBeVisible()
})

test("adding balance sends the student to the payment gateway", async ({ page, request, mail, epoint }) => {
  const student = await apiCreateStudent(request, mail)
  await uiLogin(page, student.email, student.password)
  await page.route("https://pay.invalid/**", (r) => r.fulfill({ contentType: "text/html", body: "gateway" }))
  await page.goto("/az/balance")
  await expect(page.getByText(tr("balanceCurrentDesc"))).toBeVisible()
  await page.waitForLoadState("networkidle")
  await page.locator("input[inputmode=decimal]").fill("15")
  await page.getByRole("button", { name: new RegExp(tr("payNow")) }).click()
  await page.waitForURL("https://pay.invalid/**")
  expect(epoint.orders.at(-1)).toMatch(new RegExp(`^BALANCE_${student.id}_`))
})

test("profile: name and password can be changed", async ({ page, request, mail }) => {
  const student = await apiCreateStudent(request, mail)
  await uiLogin(page, student.email, student.password)
  await page.goto("/az/profile")
  const first = page.getByPlaceholder(tr("firstName"), { exact: true })
  await expect(first).toHaveValue(student.firstName)
  await first.fill("Yeni")
  await page.getByRole("button", { name: tr("save") }).click()
  await expect(page.getByText(tr("profileUpdated"))).toBeVisible()
  expect((await apiGet(request, student.token, "/auth/me")).firstName).toBe("Yeni")

  const passwords = page.locator("input[type=password]")
  await passwords.nth(0).fill(student.password)
  await passwords.nth(1).fill("Changed1!")
  await passwords.nth(2).fill("Changed1!")
  await page.getByRole("button", { name: tr("updatePasswordBtn") }).click()
  await expect(page.locator(".Toastify__toast--success").nth(1)).toBeVisible()
  await apiLogin(request, student.email, "Changed1!")
})

test("student pages and the exam screen are readable in dark mode", async ({ page, request, mail }) => {
  test.setTimeout(180_000)
  const { student, exam } = await seed({ request, mail })
  await useDarkTheme(page)
  await uiLogin(page, student.email, student.password)
  page.on("dialog", (d) => d.accept())
  const bad: string[] = []
  const look = async (name: string) => bad.push(...(await unreadableTexts(page)).map((x) => `${name}: ${x}`))
  for (const path of ["dashboard", "exams", `exams/${exam.id}`, "balance", "profile", "payments", "results", "contact"]) {
    await page.goto(`/az/${path}`)
    await page.waitForLoadState("networkidle")
    await look(path)
  }
  await startExam(page, exam.id)
  await expect(page.getByText(`Sual 1 (${exam.suffix})`)).toBeVisible()
  await look("exam")
  expect(bad).toEqual([])
})
