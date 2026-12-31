import { expect } from "@playwright/test"
import { apiCreateStudent, test, tr, uiLogin, uniqueEmail } from "./helpers"

test("registration: validation, mailed code, verification", async ({ page, mail }) => {
  const email = uniqueEmail("signup")
  await page.goto("/az/register")
  await page.locator("#firstName").fill("Leyla")
  await page.locator("#lastName").fill("Test")
  await page.locator("#email").fill(email)
  await page.locator("#password").fill("Passw0rd!")
  await page.locator("#confirmPassword").fill("another1")
  await page.locator("form button[type=submit]").click()
  await expect(page.getByText(tr("errPasswordsMismatch"))).toBeVisible()

  await page.locator("#confirmPassword").fill("Passw0rd!")
  await page.locator("form button[type=submit]").click()
  await expect(page).toHaveURL(/\/verify\?email=/)

  const [, code] = await mail.waitFor(email, /\b(\d{6})\b/)
  await page.locator("#code").fill(code === "111111" ? "222222" : "111111")
  await page.locator("form button[type=submit]").click()
  await expect(page.locator(".Toastify__toast--error").first()).toBeVisible()
  await expect(page).toHaveURL(/\/verify/)

  await page.locator("#code").fill(code)
  await page.locator("form button[type=submit]").click()
  await expect(page.getByText(tr("verifySuccess")).first()).toBeVisible()

  await uiLogin(page, email, "Passw0rd!")
  await expect(page).toHaveURL(/\/az\/dashboard/)
})

test("a wrong password shows an error and stays on login", async ({ page, request, mail }) => {
  const student = await apiCreateStudent(request, mail)
  await page.goto("/az/login")
  await page.locator("#email").fill(student.email)
  await page.locator("#password").fill("wrong-password")
  await page.locator("form button[type=submit]").click()
  await expect(page.locator(".Toastify__toast--error").first()).toBeVisible()
  await expect(page).toHaveURL(/\/az\/login/)
})

test("password reset through the mailed link", async ({ page, request, mail }) => {
  const student = await apiCreateStudent(request, mail)
  await page.goto("/az/forgot-password")
  await page.locator("#email").fill(student.email)
  await page.locator("form button[type=submit]").click()

  const [link] = await mail.waitFor(student.email, /https?:\/\/[^\s"'<>]*reset-password\?token=[\w.-]+/)
  const token = new URL(link.replaceAll("&amp;", "&")).searchParams.get("token")
  await page.goto(`/az/reset-password?token=${token}`)
  await page.locator("#password").fill("NewPassw0rd!")
  await page.locator("#confirm").fill("NewPassw0rd!")
  await page.locator("form button[type=submit]").click()
  await page.waitForURL(/\/az\/login/)

  await uiLogin(page, student.email, "NewPassw0rd!")
  await expect(page).toHaveURL(/\/az\/dashboard/)
})

test("a used or invented reset link does not show the form as usable", async ({ page }) => {
  await page.goto("/az/reset-password?token=invented")
  await page.waitForLoadState("networkidle")
  await expect(page.locator("form button[type=submit]")).toBeDisabled()
})
