// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest"
import {
  clear401Flag,
  clearAllData,
  has401Occurred,
  mark401Once,
} from "@/helper/clearalldata"
import {
  deleteCookie_EXAM_DURATION_COOKIE as deleteCookie,
  getCookie_EXAM_DURATION_COOKIE as getCookie,
  setCookie_EXAM_DURATION_COOKIE as setCookie,
} from "@/helper/ExamDurationMinutesHelper"
import { decodeHtmlEntities } from "@/helper/HTML-encodedReadHelper"
import {
  clearCachedToken,
  clearExamToken,
  getCachedToken,
  getExamToken,
  listAllExamTokenPairs,
  setCachedToken,
  setExamToken,
} from "@/lib/exam-token"
import { cn, fromCents, toCents } from "@/lib/utils"

beforeEach(() => clearAllData())

describe("money and class helpers", () => {
  it("converts amounts to cents and back without float drift", () => {
    expect(toCents("10,55")).toBe(1055)
    expect(toCents(0.1) + toCents(0.2)).toBe(30)
    expect(toCents(undefined)).toBe(0)
    expect(toCents("abc")).toBe(0)
    expect(fromCents(1055)).toBe("10.55")
    expect(fromCents(5)).toBe("0.05")
  })

  it("lets later Tailwind classes win", () => {
    expect(cn("p-2 text-sm", false && "hidden", "p-4")).toBe("text-sm p-4")
  })
})

describe("exam tokens", () => {
  it("stores one token per exam and lists all of them", () => {
    setExamToken("a", "t1")
    setCachedToken("b", "t2")
    sessionStorage.setItem("unrelated", "x")
    expect(getExamToken("a")).toBe("t1")
    expect(getCachedToken("b")).toBe("t2")
    expect(listAllExamTokenPairs()).toEqual([
      { bankId: "a", token: "t1" },
      { bankId: "b", token: "t2" },
    ])
    clearExamToken("a")
    clearCachedToken("b")
    expect(getExamToken("a")).toBe("")
    expect(listAllExamTokenPairs()).toEqual([])
  })
})

describe("cookies and stored data", () => {
  it("sets, reads and deletes the duration cookie", () => {
    setCookie("exam_durationMinutes", "45 min;x")
    expect(getCookie("exam_durationMinutes")).toBe("45 min;x")
    deleteCookie("exam_durationMinutes")
    expect(getCookie("exam_durationMinutes")).toBeNull()
  })

  it("remembers the first 401 and clears everything on logout", () => {
    mark401Once()
    expect(has401Occurred()).toBe(true)
    clear401Flag()
    expect(has401Occurred()).toBe(false)

    localStorage.setItem("accessToken", "x")
    sessionStorage.setItem("s", "1")
    document.cookie = "locale=ru"
    clearAllData()
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(0)
    expect(document.cookie).toBe("")
  })

  it("decodes HTML entities", () => {
    expect(decodeHtmlEntities("&lt;b&gt; x &amp; y &#351;")).toBe("<b> x & y ş")
  })
})
