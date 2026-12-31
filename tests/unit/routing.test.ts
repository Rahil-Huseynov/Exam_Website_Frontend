import { NextRequest } from "next/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("next/headers", () => ({ cookies: async () => ({ delete: deleted }) }))
const deleted = vi.fn()

process.env.NEXT_PUBLIC_API_URL = "http://api.test/api"
const { proxy } = await import("@/proxy")
const { GET: maintenance } = await import("@/app/api/feature/maintenance/route")
const { POST: logout } = await import("@/app/api/auth/logout/route")

let enabled = false
const fetchMock = vi.fn(async () => Response.json({ key: "maintenance", enabled }))
beforeEach(() => {
  enabled = false
  fetchMock.mockClear()
  vi.stubGlobal("fetch", fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

const visit = (path: string) => proxy(new NextRequest(`http://site.test${path}`))
const rewrite = (res: Response) => new URL(res.headers.get("x-middleware-rewrite")!).pathname
const redirect = (res: Response) => new URL(res.headers.get("location")!).pathname

describe("locale routing", () => {
  it("redirects addresses without a language to Azerbaijani", async () => {
    expect(redirect(await visit("/"))).toBe("/az")
    expect(redirect(await visit("/exams/5"))).toBe("/az/exams/5")
  })

  it("serves the localized address from the internal page", async () => {
    for (const lang of ["az", "en", "ru"]) {
      const res = await visit(`/${lang}/exams`)
      expect(rewrite(res)).toBe("/exams")
      expect(res.headers.get("x-middleware-request-x-locale")).toBe(lang)
    }
    expect(rewrite(await visit("/en"))).toBe("/")
  })

  it("leaves static files and API routes alone", async () => {
    for (const path of ["/favicon.ico", "/logo.png", "/api/auth/logout", "/_next/x.js"]) {
      expect((await visit(path)).headers.get("x-middleware-next")).toBe("1")
    }
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe("maintenance mode", () => {
  it("sends visitors to the maintenance page in their language", async () => {
    enabled = true
    expect(redirect(await visit("/ru/exams?x=1"))).toBe("/ru/maintenance")
  })

  it("keeps login, admin and payment callbacks open", async () => {
    enabled = true
    for (const path of ["/az/login", "/az/admin", "/az/payment-success", "/az/payment-error"]) {
      expect((await visit(path)).headers.get("location"), path).toBeNull()
    }
  })

  // Known issue: the API requires x-api-key, which this request does not send.
  it.fails("known issue: asks the API with the API key", async () => {
    process.env.NEXT_PUBLIC_API_KEY = "key"
    await visit("/az/exams")
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(init.headers).toMatchObject({ "x-api-key": "key" })
  })

  it("stays open when the API cannot be reached", async () => {
    fetchMock.mockRejectedValueOnce(new Error("down"))
    vi.spyOn(console, "error").mockImplementationOnce(() => {})
    expect(rewrite(await visit("/az/exams"))).toBe("/exams")
  })

  const status = async (headers: Record<string, string>) =>
    maintenance(new NextRequest("http://site.test/api/feature/maintenance", { headers }))

  it("reports the state and redirects only page loads", async () => {
    enabled = true
    expect(await (await status({})).json()).toEqual({ key: "maintenance", enabled: true })
    expect(redirect(await status({ "sec-fetch-dest": "document" }))).toBe("/maintenance")
    expect(await (await status({ "x-origin-path": "/admin" })).json()).toEqual({ key: "maintenance", enabled: false })
  })

  it("clears the access cookie on logout", async () => {
    expect(await (await logout()).json()).toEqual({ ok: true })
    expect(deleted).toHaveBeenCalledWith("accessToken")
  })
})
