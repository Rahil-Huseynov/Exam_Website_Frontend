import { expect, test as base, type APIRequestContext, type Page } from "@playwright/test"
import { translations, type Locale } from "../../lib/i18n"
import { fakeEpoint, fakeSmtp } from "./services"

export const env = {
  api: process.env.E2E_API_URL ?? "http://localhost:3002/api",
  apiKey: process.env.E2E_API_KEY ?? "",
  adminEmail: process.env.E2E_ADMIN_EMAIL ?? "",
  adminPassword: process.env.E2E_ADMIN_PASSWORD ?? "",
  smtpPort: Number(process.env.E2E_SMTP_PORT ?? 2525),
  epointPort: Number(process.env.E2E_EPOINT_PORT ?? 4010),
}

// These tests create data and switch maintenance mode on: never against the live site.
if (`${env.api} ${process.env.E2E_BASE_URL ?? ""}`.includes("imtahanver.net")) {
  throw new Error("The browser tests must not run against imtahanver.net")
}

/** A translated UI text, so that tests do not depend on wording. */
export const tr = (key: keyof typeof translations.az, locale: Locale = "az") =>
  (translations[locale] as Record<string, string>)[key] ?? String(key)

let run = 0
export const uniqueEmail = (prefix: string) => `${prefix}.${Date.now()}.${++run}@example.com`

let address = 0
/** A new client address per API call keeps the backend rate limiter out of the way. */
export const clientIp = () => `10.20.${(++address >> 8) & 255}.${address & 255}`

type Services = { mail: Awaited<ReturnType<typeof fakeSmtp>>; epoint: Awaited<ReturnType<typeof fakeEpoint>> }

export const test = base.extend<{}, Services>({
  mail: [
    async ({}, use) => {
      const mail = await fakeSmtp(env.smtpPort)
      await use(mail)
      mail.close()
    },
    { scope: "worker" },
  ],
  epoint: [
    async ({}, use) => {
      const epoint = await fakeEpoint(env.epointPort)
      await use(epoint)
      epoint.close()
    },
    { scope: "worker" },
  ],
  context: async ({ context }, use) => {
    await context.route(`${env.api}/**`, (route) =>
      route.continue({ headers: { ...route.request().headers(), "x-forwarded-for": clientIp() } }),
    )
    await use(context)
  },
})

const headers = (token?: string) => ({
  "x-api-key": env.apiKey,
  "x-forwarded-for": clientIp(),
  "user-agent": "e2e",
  ...(token ? { authorization: `Bearer ${token}` } : {}),
})

export async function apiLogin(request: APIRequestContext, email: string, password: string) {
  const res = await request.post(`${env.api}/auth/login`, { headers: headers(), data: { email, password } })
  expect(res.ok(), `login of ${email}`).toBeTruthy()
  return (await res.json()).accessToken as string
}

export async function apiPost(request: APIRequestContext, token: string, url: string, data: object) {
  const res = await request.post(env.api + url, { headers: headers(token), data })
  expect(res.ok(), `POST ${url}: ${await res.text()}`).toBeTruthy()
  return res.json()
}

export async function apiGet(request: APIRequestContext, token: string, url: string) {
  const res = await request.get(env.api + url, { headers: headers(token) })
  expect(res.ok(), `GET ${url}: ${await res.text()}`).toBeTruthy()
  return res.json()
}

/** A verified client, created through the public signup and the mailed code. */
export async function apiCreateStudent(request: APIRequestContext, mail: Services["mail"], firstName = "Tələbə") {
  const email = uniqueEmail("student")
  const password = "Passw0rd!"
  await apiPost(request, "", "/auth/user/signup", { email, password, firstName, lastName: "Test" })
  const [, code] = await mail.waitFor(email, /\b(\d{6})\b/)
  await apiPost(request, "", "/auth/user/verify-email", { email, code })
  const token = await apiLogin(request, email, password)
  const me = await apiGet(request, token, "/auth/me")
  return { email, password, firstName, token, id: me.id as number, publicId: me.publicId as string }
}

/** An exam with two questions whose correct answer is always the first option. */
export async function apiCreateExam(request: APIRequestContext, admin: string, { price = 2, type = "TEST" } = {}) {
  const suffix = `${Date.now() % 1_000_000}${++run}`
  const university = await apiPost(request, admin, "/questions/university", { name: `Universitet ${suffix}` })
  const subject = await apiPost(request, admin, "/questions/subject", { name: `Fənn ${suffix}` })
  const title = `İmtahan ${suffix}`
  const exam = await apiPost(request, admin, "/questions/exam", {
    title,
    universityId: university.id,
    subjectId: subject.id,
    year: 2026,
    price,
    questionCount: 2,
    random: false,
    durationMinutes: 30,
    type,
  })
  for (const n of [1, 2]) {
    await apiPost(request, admin, `/questions/bank/${exam.id}/question`, {
      text: `Sual ${n} (${suffix})`,
      ...(type === "TEST" ? { options: [{ text: "Düzgün" }, { text: "Səhv" }], correctAnswerText: "Düzgün" } : {}),
    })
  }
  return { id: exam.id as string, title, suffix }
}

export async function apiRegisterTeacher(
  request: APIRequestContext,
  token: string,
  fields: Record<string, string>,
) {
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  )
  const file = { name: "doc.png", mimeType: "image/png", buffer: png }
  const res = await request.post(`${env.api}/admin/teachers`, {
    headers: headers(token),
    multipart: { ...fields, idFront: file, diploma: file },
  })
  expect(res.ok(), `register teacher: ${await res.text()}`).toBeTruthy()
}

export async function uiLogin(page: Page, email: string, password: string) {
  await page.goto("/az/login")
  await page.locator("#email").fill(email)
  await page.locator("#password").fill(password)
  await page.locator("form button[type=submit]").click()
  await page.waitForURL((url) => !url.pathname.endsWith("/login"))
}

export async function useDarkTheme(page: Page) {
  await page.addInitScript(() => localStorage.setItem("theme", "dark"))
}

/** Visible texts whose contrast with their background is so low that they are unreadable. */
export async function unreadableTexts(page: Page) {
  await page.waitForTimeout(800) // theme transitions
  return page.evaluate(() => {
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = 1
    const g = canvas.getContext("2d", { willReadFrequently: true })!
    type C = number[]
    const rgba = (color: string): C => {
      g.clearRect(0, 0, 1, 1)
      g.fillStyle = color
      g.fillRect(0, 0, 1, 1)
      const d = g.getImageData(0, 0, 1, 1).data
      return [d[0], d[1], d[2], d[3] / 255]
    }
    const over = (top: C, bottom: C): C => [0, 1, 2].map((i) => top[i] * top[3] + bottom[i] * (1 - top[3])).concat(1)
    const luminance = (c: C) => {
      const [r, gr, b] = c.slice(0, 3).map((v) => {
        const x = v / 255
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * gr + 0.0722 * b
    }
    const background = (el: Element) => {
      const chain: Element[] = []
      for (let e: Element | null = el; e; e = e.parentElement) chain.unshift(e)
      return chain.reduce<C>((bg, e) => {
        const c = rgba(getComputedStyle(e).backgroundColor)
        return c[3] > 0 ? over(c, bg) : bg
      }, [255, 255, 255, 1])
    }
    const bad: string[] = []
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
      const text = Array.from(el.childNodes)
        .filter((n) => n.nodeType === 3)
        .map((n) => n.textContent?.trim())
        .join(" ")
        .trim()
      if (!text || el.closest("[aria-hidden=true],.sr-only,script,style,.Toastify,[disabled],[data-disabled]")) continue
      const box = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      if (box.width < 2 || box.height < 2 || style.visibility === "hidden") continue
      let opacity = 1
      let gradient = false
      for (let e: Element | null = el; e; e = e.parentElement) {
        opacity *= Number(getComputedStyle(e).opacity)
        // Gradient backgrounds cannot be measured this way.
        if (getComputedStyle(e).backgroundImage.includes("gradient") && e !== document.body) gradient = true
      }
      if (opacity < 0.3 || gradient) continue
      const bg = background(el)
      const fg = over(rgba(style.color), bg)
      const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a)
      const ratio = (hi + 0.05) / (lo + 0.05)
      if (ratio < 2.6) bad.push(`${ratio.toFixed(2)} "${text.slice(0, 40)}"`)
    }
    return bad
  })
}
