"use client"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import HTMLEncodedReader from "@/lib/HTML-encodedReader"
import type { ExamQuestionFull, ExamStatus, WithdrawalStatus } from "@/lib/teacher-api"
import type { Subject, University } from "@/lib/api"
import { Check } from "lucide-react"
import type { ReactNode } from "react"

export const money = (n: number) => `${Number(n || 0).toFixed(2)} AZN`

export const imageSrc = (u: string) =>
  u.startsWith("/") ? (process.env.NEXT_PUBLIC_API_URL_FOR_IMAGE || "") + u : u

export function localizedName(item: University | Subject | undefined, locale: string) {
  if (!item) return ""
  const byLocale = locale === "az" ? item.nameAz : locale === "ru" ? item.nameRu : item.nameEn
  return byLocale || item.name
}

const EXAM_STATUS = {
  DRAFT: { key: "teacher.status.DRAFT", className: "bg-slate-500" },
  PENDING: { key: "teacher.status.PENDING", className: "bg-amber-500" },
  APPROVED: { key: "teacher.status.APPROVED", className: "bg-emerald-600" },
  REJECTED: { key: "teacher.status.REJECTED", className: "bg-red-600" },
} as const

const PAYOUT_STATUS = {
  PENDING: { key: "teacher.payout.PENDING", className: "bg-amber-500" },
  PAID: { key: "teacher.payout.PAID", className: "bg-emerald-600" },
  REJECTED: { key: "teacher.payout.REJECTED", className: "bg-red-600" },
} as const

export function ExamStatusBadge({ status }: { status: ExamStatus }) {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  return <Badge className={`border-0 text-white ${EXAM_STATUS[status].className}`}>{t(EXAM_STATUS[status].key)}</Badge>
}

export function PayoutStatusBadge({ status }: { status: WithdrawalStatus }) {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  return <Badge className={`border-0 text-white ${PAYOUT_STATUS[status].className}`}>{t(PAYOUT_STATUS[status].key)}</Badge>
}

export function StatCard({ label, value, icon }: { label: string; value: ReactNode; icon: ReactNode }) {
  return (
    <Card className="border-purple-100 dark:border-purple-900/40 shadow-lg shadow-purple-100/50 dark:shadow-none">
      <CardContent className="px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-medium">
          <span>{label}</span>
          <span className="text-purple-500">{icon}</span>
        </div>
        <div className="mt-2 text-lg sm:text-2xl font-bold bg-gradient-to-r from-purple-600 to-cyan-600 bg-clip-text text-transparent">
          {value}
        </div>
      </CardContent>
    </Card>
  )
}

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
    </div>
  )
}

/** Read-only question with the correct answer marked. Content is sanitised by HTMLEncodedReader. */
export function QuestionView({ question, index }: { question: ExamQuestionFull; index: number }) {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  return (
    <div className="rounded-xl border p-3 sm:p-4 space-y-3">
      <div className="flex gap-2">
        <span className="font-semibold">{index + 1}.</span>
        <HTMLEncodedReader className="font-medium" content={question.text} />
      </div>
      {question.images.map((im) => (
        <img key={im.id} src={imageSrc(im.url)} alt="" className="max-h-64 rounded-lg border bg-white" />
      ))}
      {question.options.map((o, i) => {
        const correct = o.id === question.correctOptionId
        return (
          <div
            key={o.id}
            className={`flex items-start gap-2 rounded-lg border p-2 ${correct ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30" : ""}`}
          >
            <span className="font-medium">{String.fromCharCode(65 + i)})</span>
            <div className="flex-1 space-y-2">
              <HTMLEncodedReader content={o.text} />
              {o.images.map((im) => (
                <img key={im.id} src={imageSrc(im.url)} alt="" className="max-h-40 rounded-lg border bg-white" />
              ))}
            </div>
            {correct && <Check className="h-4 w-4 text-emerald-600" aria-label={t("teacher.q.correct")} />}
          </div>
        )
      })}
      {[
        { label: t("teacher.q.prompt"), value: question.prompt },
        { label: t("teacher.q.answerKey"), value: question.answerKey },
      ]
        .filter((x) => x.value)
        .map((x) => (
          <div key={x.label} className="text-sm">
            <div className="text-muted-foreground">{x.label}</div>
            <HTMLEncodedReader content={x.value as string} />
          </div>
        ))}
    </div>
  )
}
