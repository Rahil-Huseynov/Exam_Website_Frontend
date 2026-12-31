// @vitest-environment jsdom
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import HTMLEncodedReader from "@/lib/HTML-encodedReader"

const render = (content: string) => renderToStaticMarkup(createElement(HTMLEncodedReader, { content }))

describe("question HTML rendering", () => {
  it("renders encoded markup", () => {
    expect(render("&lt;sup&gt;2&lt;/sup&gt;")).toContain("<sup>2</sup>")
  })

  it("removes scripts, event handlers and javascript links, also when entity-encoded", () => {
    for (const content of [
      '<img src=x onerror="alert(1)">',
      "&lt;script&gt;alert(1)&lt;/script&gt;",
      '&lt;a href="javascript:alert(1)"&gt;x&lt;/a&gt;',
      "&lt;svg&gt;&lt;g onload=alert(1)&gt;&lt;/g&gt;&lt;/svg&gt;",
    ]) {
      expect(render(content), content).not.toMatch(/onerror|onload|<script|javascript:/i)
    }
  })
})
