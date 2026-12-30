import { expect, test as base, type APIRequestContext, type Page } from "@playwright/test"

export const env = {
  api: process.env.E2E_API_URL ?? "http://localhost:3002/api",
  apiKey: process.env.E2E_API_KEY ?? "",
  adminEmail: process.env.E2E_ADMIN_EMAIL ?? "",
  adminPassword: process.env.E2E_ADMIN_PASSWORD ?? "",
}

let address = 0
/** A new client address per API call keeps the backend rate limiter out of the way. */
export const clientIp = () => `10.20.${(++address >> 8) & 255}.${address & 255}`

export const test = base.extend({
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
