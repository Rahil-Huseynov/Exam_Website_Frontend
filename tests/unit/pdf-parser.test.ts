// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest"
import { pdfParseForWriting } from "@/lib/pdf-parse-for-writing"
import { mergePagesForParsing, parseQuestionsFromPages, parseQuestionsFromPdfPagesSmart, parseQuestionsFromText } from "@/lib/pdf-parser"
import type { PdfPageData } from "@/lib/pdf-read"

const page = (n: number, lines: string[], figures: any[] = []) =>
  ({
    page: n,
    text: lines.join("\n"),
    lines: lines.map((text, i) => ({ text, yPx: i * 20, xPx: 0 })),
    figures,
  }) as unknown as PdfPageData

const summary = (qs: { qNo?: number; text: string; options: { text: string }[] }[]) =>
  qs.map((q) => [q.qNo, q.text, q.options.map((o) => o.text)])

describe("test questions from PDF text", () => {
  it("reads options on separate lines, including wrapped lines", () => {
    const parsed = parseQuestionsFromText("1. What is\n2+2?\nA) three\nB) four\nstill four\n2) Sky colour?\na. blue\nb. red")
    expect(summary(parsed)).toEqual([
      [1, "What is 2+2?", ["three", "four still four"]],
      [2, "Sky colour?", ["blue", "red"]],
    ])
  })

  it("reads options written on the question line", () => {
    expect(summary(parseQuestionsFromText("3. Capital? A) Baku B) Ganja C) Sheki"))).toEqual([
      [3, "Capital?", ["Baku", "Ganja", "Sheki"]],
    ])
  })

  it("accepts Arabic digits, keeps at most five options and skips questions without options", () => {
    const parsed = parseQuestionsFromText("١. سؤال\nA) a\nB) b\nC) c\nD) d\nE) e\nF) f\n2. open question only")
    expect(parsed).toHaveLength(1)
    expect(parsed[0].qNo).toBe(1)
    expect(parsed[0].options).toHaveLength(5)
  })

  it("gives every question and option a unique id", () => {
    const parsed = parseQuestionsFromText("1. a?\nA) x\nB) y\n2. b?\nA) x\nB) y")
    const ids = parsed.flatMap((q) => [q.tempId, ...q.options.map((o) => o.tempOptionId)])
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("marks page boundaries", () => {
    expect(mergePagesForParsing([{ page: 1, text: "a" }, { page: 2, text: "b" }])).toBe("[PAGE:1]\na\n\n\n[PAGE:2]\nb")
  })
})

describe("test questions from PDF pages", () => {
  it("joins options that continue on the next page", () => {
    const parsed = parseQuestionsFromPages([page(1, ["1. Q?", "A) one", "B) two"]), page(2, ["C) three", "2. R?", "A) x", "B) y"])])
    expect(summary(parsed)).toEqual([
      [1, "Q?", ["one", "two", "three"]],
      [2, "R?", ["x", "y"]],
    ])
  })

  it("attaches a figure only to the question that refers to it", () => {
    const figure = { yTop: 5, yBottom: 15, dataUrl: "data:fig" }
    const [withHint] = parseQuestionsFromPages([page(1, ["1. See diagram 2", "A) one", "B) two"], [figure])])
    const [without] = parseQuestionsFromPages([page(1, ["1. Plain", "A) one", "B) two"], [figure])])
    expect(withHint.clipUrls).toEqual(["data:fig"])
    expect(without.clipUrls).toEqual([])
  })

  it("does not list the same question twice when both readers find it", async () => {
    const parsed = await parseQuestionsFromPdfPagesSmart([page(1, ["1. Q?", "A) one", "B) two"])])
    expect(parsed).toHaveLength(1)
  })
})

describe("writing questions", () => {
  it("numbers, joins and sorts questions across pages", () => {
    expect(pdfParseForWriting(["intro\n2. Second\ncontinued", "1. First\n\n3. Third"])).toEqual([
      { qNo: 1, text: "First" },
      { qNo: 2, text: "Second continued" },
      { qNo: 3, text: "Third" },
    ])
  })

  it("rebuilds lines from the positions of PDF text items", async () => {
    const item = (str: string, x: number, y: number) => ({ str, transform: [1, 0, 0, 1, x, y] })
    vi.doMock("pdfjs-dist", () => ({
      GlobalWorkerOptions: {},
      getDocument: () => ({
        promise: Promise.resolve({
          numPages: 1,
          getPage: async () => ({
            getTextContent: async () => ({ items: [item("world", 50, 700), item("2.", 0, 650), item("hello", 0, 700), item("next", 20, 650)] }),
          }),
        }),
      }),
    }))
    const { pdfReadForWriting } = await import("@/lib/pdf-read-for-writing")
    const progress: number[] = []
    await expect(pdfReadForWriting(new File(["x"], "a.pdf"), (p) => progress.push(p))).resolves.toEqual(["hello world\n2. next"])
    expect(progress).toEqual([100])
  })
})
