// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("react-toastify", () => ({ toast: { error: vi.fn() } }))

let api: (typeof import("@/lib/api"))["api"]
let toastError: ReturnType<typeof vi.fn>
const fetchMock = vi.fn()

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_URL = "http://api.test/api"
  process.env.NEXT_PUBLIC_API_KEY = "key"
  api = (await import("@/lib/api")).api
  toastError = (await import("react-toastify")).toast.error as any
})

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock)
  window.history.pushState({}, "", "/en/dashboard")
  api.clearToken()
})
afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
  toastError.mockClear()
})

const reply = (body: unknown, status = 200) => fetchMock.mockResolvedValueOnce(Response.json(body, { status }))
const sent = () => {
  const [url, init] = fetchMock.mock.calls[0]
  return { url: String(url), init, body: init.body ? JSON.parse(init.body) : undefined }
}

describe("API client", () => {
  it("sends the API key, and the token once logged in", async () => {
    reply({ accessToken: "jwt" })
    await api.login("a@b.az", "secret1")
    expect(sent().url).toBe("http://api.test/api/auth/login")
    expect(sent().init.headers).toMatchObject({ "x-api-key": "key", "Content-Type": "application/json" })
    expect(sent().init.headers.Authorization).toBeUndefined()
    expect(localStorage.getItem("accessToken")).toBe("jwt")

    fetchMock.mockClear()
    reply({})
    await api.getProfile()
    expect(sent().init.headers.Authorization).toBe("Bearer jwt")

    api.clearToken()
    expect(localStorage.getItem("accessToken")).toBeNull()
  })

  it.each([
    ["register", () => api.register("a@b.az", "secret1", "Ali", "Veli"), "/auth/user/signup", { email: "a@b.az", password: "secret1", firstName: "Ali", lastName: "Veli" }],
    ["verify email", () => api.verifyEmail("a@b.az", "123456"), "/auth/user/verify-email", { email: "a@b.az", code: "123456" }],
    ["forgot password", () => api.forgotPassword("a@b.az"), "/auth/forgot-password", { email: "a@b.az" }],
    ["reset password", () => api.resetPassword("tok", "secret1"), "/auth/reset-password", { token: "tok", newPassword: "secret1" }],
    ["top up", () => api.adminTopUpByPublicId("U-1", 5), "/auth/admin/topup-by-publicid", { publicId: "U-1", amount: 5 }],
  ])("%s posts the fields the backend expects", async (_name, call, path, body) => {
    reply({})
    await call()
    expect(sent().url).toBe("http://api.test/api" + path)
    expect(sent().init.method).toBe("POST")
    expect(sent().body).toEqual(body)
  })

  it("encodes query parameters", async () => {
    reply({ users: [] })
    await api.getUsers({ page: 2, limit: 10, search: "a&b c" })
    expect(sent().url).toBe("http://api.test/api/auth/users?page=2&limit=10&search=a%26b+c")
  })

  it("accepts an empty response", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
    await expect(api.getProfile()).resolves.toEqual({})
  })

  it("shows the server's message in the current language and keeps the status", async () => {
    reply({ message: "AZ: Tapılmadı\nEN: Not found\nRU: Не найдено" }, 404)
    await expect(api.getProfile()).rejects.toMatchObject({ status: 404 })
    expect(toastError.mock.calls[0][0]).toBe("Not found")
  })

  it("translates validation lists", async () => {
    window.history.pushState({}, "", "/az/x")
    reply({ message: ["email must be an email"] }, 400)
    await expect(api.getProfile()).rejects.toThrow("E-poçt")
  })

  it("unifies the low balance message", async () => {
    reply({ message: "Balans kifayət etmir" }, 400)
    await expect(api.getProfile()).rejects.toThrow("Insufficient balance")
  })

  it("reports network failures", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("offline"))
    await expect(api.getProfile()).rejects.toThrow("Network error")
    expect(toastError.mock.calls[0][0]).toBe("Network error. Check your internet connection.")
  })

  it("does not show a toast for a failed login (the form does)", async () => {
    reply({ message: "Invalid credentials" }, 401)
    await expect(api.login("a@b.az", "bad")).rejects.toMatchObject({ status: 401 })
    expect(toastError).not.toHaveBeenCalled()
  })
})
