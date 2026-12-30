import { describe, expect, it } from "vitest"
import { formatServerMessage } from "@/lib/api-errors"

describe("formatServerMessage", () => {
  it("translates validator messages with field names", () => {
    expect(formatServerMessage(["email must be an email"], "az")).toBe("E-poçt: e-poçt ünvanı yanlışdır")
    expect(formatServerMessage("password must be longer than or equal to 8 characters", "en")).toBe(
      "Password: at least 8 characters",
    )
  })

  it("picks the requested language from AZ/EN/RU messages", () => {
    const message = "AZ: Salam\nEN: Hello\nRU: Привет"
    expect(formatServerMessage(message, "en")).toBe("Hello")
    expect(formatServerMessage(message, "ru")).toBe("Привет")
  })

  it("removes duplicates and keeps unknown messages", () => {
    expect(formatServerMessage(["Something odd", "Something odd"], "en")).toBe("Something odd")
    expect(formatServerMessage(undefined, "en")).toBe("")
  })
})
