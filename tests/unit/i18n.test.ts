import { describe, expect, it } from "vitest"
import { translations } from "@/lib/i18n"

const az = Object.keys(translations.az)
const teacherKeys = az.filter((k) => /^(teacher|adminNav)/.test(k))

describe("translations", () => {
  it("has teacher keys to compare", () => {
    expect(teacherKeys.length).toBeGreaterThan(50)
  })

  it.each(["en", "ru"] as const)("%s contains every teacher and admin menu text", (locale) => {
    const dictionary = translations[locale] as Record<string, string>
    expect(teacherKeys.filter((k) => !dictionary[k]?.trim())).toEqual([])
  })
})
