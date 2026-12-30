import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const error = vi.fn()
vi.mock("react-toastify", () => ({ toast: { error } }))

describe("toast errors", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.resetModules()
    error.mockClear()
  })
  afterEach(() => vi.useRealTimers())

  it("drops a component's follow-up right after an API error", async () => {
    const { toastApiError, toastComponentError } = await import("@/lib/toast-errors")
    toastApiError("Server said no")
    toastComponentError("Generic failure")
    expect(error).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(300)
    toastComponentError("Another problem")
    expect(error).toHaveBeenCalledTimes(2)
  })

  it("strips the status suffix and ignores empty messages", async () => {
    const { toastComponentError } = await import("@/lib/toast-errors")
    toastComponentError("Failed (Status: 500)")
    toastComponentError("")
    expect(error).toHaveBeenCalledTimes(1)
    expect(error.mock.calls[0][0]).toBe("Failed")
  })
})
