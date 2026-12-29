"use client"
import { useCallback, useEffect, useState } from "react"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { moderationApi, type ExamStatus, type ModerationExam, type ModerationExamDetail } from "@/lib/teacher-api"
import { ExamStatusBadge, localizedName, money, QuestionView, Spinner } from "@/components/teacher/shared"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { toastError, toastSuccess } from "@/lib/toast"

const FILTERS: ExamStatus[] = ["PENDING", "APPROVED", "REJECTED"]

export function ModerationTab() {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const [status, setStatus] = useState<ExamStatus>("PENDING")
  const [items, setItems] = useState<ModerationExam[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState<ModerationExamDetail | null>(null)
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await moderationApi.list(status))
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => {
    load()
  }, [load])

  async function view(id: string) {
    try {
      setReason("")
      setOpen(await moderationApi.detail(id))
    } catch {}
  }

  async function decide(approve: boolean) {
    if (!open?.submittedAt) return
    if (!approve && reason.trim().length < 3) return toastError(t("teacher.moderation.reasonRequired"))
    try {
      setBusy(true)
      if (approve) await moderationApi.approve(open.id, open.submittedAt)
      else await moderationApi.reject(open.id, open.submittedAt, reason.trim())
      toastSuccess(t("teacher.saved"))
      setOpen(null)
    } catch {
    } finally {
      setBusy(false)
      await load()
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("teacher.moderation.title")}</CardTitle>
        <CardDescription>{t("teacher.moderation.desc")}</CardDescription>
        <div className="flex flex-wrap gap-2 pt-2">
          {FILTERS.map((f) => (
            <Button
              key={f}
              size="sm"
              variant={status === f ? "default" : "outline"}
              className={status === f ? "bg-purple-600 hover:bg-purple-700 text-white" : ""}
              onClick={() => setStatus(f)}
            >
              {t(`teacher.status.${f}` as "teacher.status.PENDING")}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {loading ? (
          <Spinner />
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("teacher.moderation.empty")}</p>
        ) : (
          items.map((e) => (
            <div key={e.id} className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{e.title}</span>
                  <ExamStatusBadge status={e.status} />
                </div>
                <div className="text-sm text-muted-foreground">
                  {t("teacher.author")}: {e.author} • {localizedName(e.university, locale)} •{" "}
                  {localizedName(e.subject, locale)} • {money(e.price)} • {t("questions")}: {e.questionsTotal}
                </div>
              </div>
              <Button variant="outline" onClick={() => view(e.id)}>
                {t("teacher.moderation.review")}
              </Button>
            </div>
          ))
        )}
      </CardContent>

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="!w-[96vw] !max-w-4xl max-h-[92vh] overflow-y-auto content-start">
          {open && (
            <>
              <DialogHeader>
                <DialogTitle>{open.title}</DialogTitle>
                <DialogDescription>
                  {t("teacher.author")}: {open.author} • {money(open.price)} • {open.durationMinutes} {t("minutes")} •{" "}
                  {t("teacher.exam.questionCount")}: {open.questionCount} / {open.questions.length}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                {open.questions.map((q, i) => (
                  <QuestionView key={q.id} question={q} index={i} />
                ))}
              </div>
              {open.status === "PENDING" && (
                <div className="space-y-3 border-t pt-4">
                  <Textarea
                    value={reason}
                    maxLength={2000}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t("teacher.moderation.reason")}
                  />
                  <div className="flex gap-2">
                    <Button disabled={busy} onClick={() => decide(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                      {t("teacher.moderation.approve")}
                    </Button>
                    <Button variant="destructive" disabled={busy} onClick={() => decide(false)}>
                      {t("teacher.moderation.reject")}
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  )
}
