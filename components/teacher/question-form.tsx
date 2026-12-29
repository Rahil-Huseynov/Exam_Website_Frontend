"use client"
import { useState } from "react"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SimpleMathEditor } from "@/components/simple-math-editor"
import { latexToHtml } from "@/components/latex-preview"
import { toastError } from "@/lib/toast"
import type { ExamQuestionFull, QuestionPayload } from "@/lib/teacher-api"
import { imageSrc } from "./shared"
import { Plus, Trash2, X } from "lucide-react"

type Option = { key: string; text: string; imageUrls: string[] }

const newOption = (): Option => ({ key: Math.random().toString(36).slice(2), text: "", imageUrls: [] })

function ImageField({ urls, onChange }: { urls: string[]; onChange: (update: (prev: string[]) => string[]) => void }) {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)

  function add(files: FileList | null) {
    Array.from(files ?? []).forEach((file) => {
      if (file.size > 8 * 1024 * 1024) return toastError(t("teacher.q.imageTooLarge"))
      const reader = new FileReader()
      reader.onload = () => onChange((prev) => [...prev, reader.result as string].slice(0, 5))
      reader.readAsDataURL(file)
    })
  }

  return (
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">{t("teacher.q.images")}</Label>
      <Input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple
        onChange={(e) => {
          add(e.target.files)
          e.target.value = ""
        }}
      />
      {urls.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {urls.map((u, i) => (
            <div key={i} className="relative">
              <img src={imageSrc(u)} alt="" className="max-h-32 rounded-lg border bg-white" />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="absolute top-1 right-1 h-7 w-7 p-0"
                onClick={() => onChange((prev) => prev.filter((_, j) => j !== i))}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function QuestionForm({
  type,
  initial,
  busy,
  onSave,
  onCancel,
}: {
  type: "TEST" | "WRITING"
  initial?: ExamQuestionFull
  busy: boolean
  onSave: (payload: QuestionPayload) => void
  onCancel: () => void
}) {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)

  const [text, setText] = useState(initial?.text ?? "")
  const [images, setImages] = useState<string[]>(initial?.images.map((i) => i.url) ?? [])
  const [prompt, setPrompt] = useState(initial?.prompt ?? "")
  const [answerKey, setAnswerKey] = useState(initial?.answerKey ?? "")
  const [options, setOptions] = useState<Option[]>(() =>
    initial?.options.length
      ? initial.options.map((o) => ({ key: o.id, text: o.text, imageUrls: o.images.map((i) => i.url) }))
      : [newOption(), newOption(), newOption(), newOption()],
  )
  const [correctKey, setCorrectKey] = useState(initial?.correctOptionId ?? "")

  const patchOption = (key: string, change: (o: Option) => Partial<Option>) =>
    setOptions((prev) => prev.map((o) => (o.key === key ? { ...o, ...change(o) } : o)))

  function save() {
    if (!text.trim()) return toastError(t("teacher.q.textRequired"))
    if (type === "WRITING") {
      return onSave({
        text: latexToHtml(text),
        prompt: latexToHtml(prompt),
        answerKey: latexToHtml(answerKey),
        imageUrls: images,
      })
    }
    const filled = options.filter((o) => o.text.trim())
    if (filled.length < 2) return toastError(t("teacher.q.minOptions"))
    const correct = filled.find((o) => o.key === correctKey)
    if (!correct) return toastError(t("teacher.q.selectCorrect"))
    onSave({
      text: latexToHtml(text),
      options: filled.map((o) => ({ text: latexToHtml(o.text), imageUrls: o.imageUrls })),
      correctAnswerText: latexToHtml(correct.text),
      imageUrls: images,
    })
  }

  return (
    <Card className="border-purple-300 dark:border-purple-800">
      <CardHeader>
        <CardTitle className="text-base">{initial ? t("teacher.q.edit") : t("teacher.q.add")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>{t("teacher.q.text")}</Label>
          <SimpleMathEditor value={text} onChange={setText} />
        </div>
        <ImageField urls={images} onChange={(update) => setImages(update)} />

        {type === "WRITING" ? (
          <>
            <div className="space-y-2">
              <Label>{t("teacher.q.prompt")}</Label>
              <SimpleMathEditor value={prompt} onChange={setPrompt} />
            </div>
            <div className="space-y-2">
              <Label>{t("teacher.q.answerKey")}</Label>
              <SimpleMathEditor value={answerKey} onChange={setAnswerKey} />
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <Label>{t("teacher.q.options")}</Label>
            {options.map((o, i) => (
              <div key={o.key} className="flex items-start gap-2 rounded-lg border p-3">
                <input
                  type="radio"
                  name="correct-option"
                  className="mt-3 h-4 w-4 accent-purple-600"
                  checked={correctKey === o.key}
                  onChange={() => setCorrectKey(o.key)}
                  title={t("teacher.q.correct")}
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <SimpleMathEditor
                    value={o.text}
                    onChange={(value) => patchOption(o.key, () => ({ text: value }))}
                    placeholder={`${String.fromCharCode(65 + i)})`}
                  />
                  <ImageField
                    urls={o.imageUrls}
                    onChange={(update) => patchOption(o.key, (cur) => ({ imageUrls: update(cur.imageUrls) }))}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={options.length <= 2}
                  onClick={() => setOptions((prev) => prev.filter((x) => x.key !== o.key))}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {options.length < 5 && (
              <Button type="button" variant="outline" size="sm" onClick={() => setOptions((p) => [...p, newOption()])}>
                <Plus className="h-4 w-4 mr-1" />
                {t("teacher.q.addOption")}
              </Button>
            )}
          </div>
        )}

        <div className="flex gap-2">
          <Button type="button" onClick={save} disabled={busy} className="bg-purple-600 hover:bg-purple-700 text-white">
            {busy ? t("processing") : t("save")}
          </Button>
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            {t("cancel")}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
