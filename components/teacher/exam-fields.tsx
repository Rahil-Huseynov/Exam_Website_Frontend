"use client"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export type ExamForm = {
  title: string
  year: string
  price: string
  questionCount: string
  durationMinutes: string
  random: boolean
}

/** Fields a teacher can set both when creating an exam and while it is a draft. */
export function ExamFields({
  form,
  onChange,
  disabled,
}: {
  form: ExamForm
  onChange: (change: Partial<ExamForm>) => void
  disabled?: boolean
}) {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)

  const numbers = [
    { key: "year", label: t("year"), min: 1900, step: "1" },
    { key: "price", label: `${t("price")} (AZN)`, min: 0, step: "0.01" },
    { key: "questionCount", label: t("teacher.exam.questionCount"), min: 1, step: "1" },
    { key: "durationMinutes", label: t("teacher.exam.duration"), min: 1, step: "1" },
  ] as const

  return (
    <>
      <div className="space-y-2 md:col-span-2">
        <Label htmlFor="title">{t("teacher.exam.title")}</Label>
        <Input
          id="title"
          required
          maxLength={200}
          value={form.title}
          disabled={disabled}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </div>
      {numbers.map((n) => (
        <div key={n.key} className="space-y-2">
          <Label htmlFor={n.key}>{n.label}</Label>
          <Input
            id={n.key}
            type="number"
            required
            min={n.min}
            step={n.step}
            value={form[n.key]}
            disabled={disabled}
            onChange={(e) => onChange({ [n.key]: e.target.value })}
          />
        </div>
      ))}
      <div className="space-y-2">
        <Label>{t("teacher.exam.order")}</Label>
        <Select value={String(form.random)} disabled={disabled} onValueChange={(v) => onChange({ random: v === "true" })}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="true">{t("teacher.exam.random")}</SelectItem>
            <SelectItem value="false">{t("teacher.exam.sequential")}</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </>
  )
}

export const toExamPayload = (f: ExamForm) => ({
  title: f.title.trim(),
  year: Number(f.year),
  price: Number(f.price),
  questionCount: Number(f.questionCount),
  durationMinutes: Number(f.durationMinutes),
  random: f.random,
})
