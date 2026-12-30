import { describe, expect, it } from "vitest"
import { validateTeacher } from "@/components/admin/teacher-validation"

const form = (overrides: Record<string, string> = {}) => {
  const data = new FormData()
  const values = {
    firstName: "Aysel",
    lastName: "Məmmədova",
    email: "teacher@example.com",
    password: "Teacher123",
    fin: "5AB12CD",
    idSerial: "AA1234567",
    phone: "+994 50 123 45 67",
    bankCard: "4111 1111 1111 1111",
    ...overrides,
  }
  Object.entries(values).forEach(([k, v]) => data.append(k, v))
  return data
}

describe("validateTeacher", () => {
  it("accepts a correct form", () => {
    expect(validateTeacher(form())).toBeNull()
  })

  it.each([
    ["firstName", "A"],
    ["lastName", ""],
    ["email", "no-at-sign"],
    ["password", "short"],
    ["fin", "123"],
    ["idSerial", "1234"],
    ["phone", "abc"],
    ["bankCard", "4111"],
    ["bankCard", "4111111111111112"],
  ])("reports %s = %j", (field, value) => {
    expect(validateTeacher(form({ [field]: value }))?.field).toBe(field)
  })
})
