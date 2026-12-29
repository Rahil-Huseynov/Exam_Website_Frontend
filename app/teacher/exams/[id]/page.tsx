"use client"
import type React from "react"
import { useCallback, useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { teacherApi, type QuestionPayload, type TeacherExamDetail } from "@/lib/teacher-api"
import { ExamFields, toExamPayload, type ExamForm } from "@/components/teacher/exam-fields"
import { ExamStatusBadge, localizedName, QuestionView, Spinner } from "@/components/teacher/shared"
import { QuestionForm } from "@/components/teacher/question-form"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toastSuccess } from "@/lib/toast"
import { Pencil, Plus, Send, Trash2, Undo2 } from "lucide-react"

const toForm = (e: TeacherExamDetail): ExamForm => ({
  title: e.title,
  year: String(e.year),
  price: String(e.price),
  questionCount: String(e.questionCount),
  durationMinutes: String(e.durationMinutes),
  random: e.random,
})

export default function TeacherExamPage() {
  const { id } = useParams<{ id: string }>()
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const router = useRouter()
  const [exam, setExam] = useState<TeacherExamDetail | null>(null)
  const [form, setForm] = useState<ExamForm | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  /** question id being edited, "new" for the add form, or null */
  const [editing, setEditing] = useState<string | null>(null)

  const load = useCallback(async () => {
    const data = await teacherApi.exam(id)
    setExam(data)
    return data
  }, [id])

  useEffect(() => {
    load()
      .then((data) => setForm(toForm(data)))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [load])

  async function run(action: () => Promise<unknown>, success: string) {
    try {
      setBusy(true)
      await action()
      toastSuccess(success)
      await load()
      return true
    } catch {
      return false // the API client already showed the error
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Spinner />
  if (!exam || !form) return <p className="py-8 text-center text-muted-foreground">{t("examNotFound")}</p>

  const editable = exam.status === "DRAFT" || exam.status === "REJECTED"

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault()
    await run(() => teacherApi.updateExam(id, toExamPayload(form!)), t("teacher.saved"))
  }

  async function saveQuestion(payload: QuestionPayload) {
    const ok = await run(
      () => (editing === "new" ? teacherApi.addQuestion(id, payload) : teacherApi.updateQuestion(editing!, payload)),
      t("teacher.saved"),
    )
    if (ok) setEditing(null)
  }

  async function removeExam() {
    if (!window.confirm(t("teacher.exam.confirmDelete"))) return
    try {
      setBusy(true)
      await teacherApi.deleteExam(id)
      router.replace(`/${locale}/teacher/exams`)
    } catch {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="p-4 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold">{exam.title}</h2>
            <ExamStatusBadge status={exam.status} />
          </div>
          <div className="text-sm text-muted-foreground">
            {localizedName(exam.university, locale)} • {localizedName(exam.subject, locale)} • {t("teacher.author")}:{" "}
            {exam.author}
          </div>
          <div className="text-sm">
            {t("teacher.exam.progress", { count: exam.questions.length, required: exam.questionCount })}
          </div>
          {exam.status === "REJECTED" && exam.rejectReason && (
            <div className="rounded-lg border border-red-300 bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-300">
              {t("teacher.exam.rejectReason")}: {exam.rejectReason}
            </div>
          )}
          {!editable && <p className="text-sm text-muted-foreground">{t("teacher.exam.locked")}</p>}
          <div className="flex flex-wrap gap-2 pt-2">
            {editable && (
              <>
                <Button
                  disabled={busy || exam.questions.length < exam.questionCount}
                  onClick={() => run(() => teacherApi.submit(id), t("teacher.exam.submitted"))}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  <Send className="h-4 w-4 mr-1" />
                  {t("teacher.exam.submit")}
                </Button>
                <Button variant="destructive" disabled={busy} onClick={removeExam}>
                  <Trash2 className="h-4 w-4 mr-1" />
                  {t("delete")}
                </Button>
              </>
            )}
            {exam.status === "PENDING" && (
              <Button variant="outline" disabled={busy} onClick={() => run(() => teacherApi.unsubmit(id), t("teacher.saved"))}>
                <Undo2 className="h-4 w-4 mr-1" />
                {t("teacher.exam.unsubmit")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {editable && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("teacher.exam.settings")}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveSettings} className="grid gap-4 md:grid-cols-2">
              <ExamFields form={form} onChange={(c) => setForm((f) => ({ ...f!, ...c }))} disabled={busy} />
              <div className="md:col-span-2">
                <Button type="submit" variant="outline" disabled={busy}>
                  {t("save")}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">
            {t("questions")} ({exam.questions.length})
          </h3>
          {editable && editing !== "new" && (
            <Button variant="outline" onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4 mr-1" />
              {t("teacher.q.add")}
            </Button>
          )}
        </div>

        {editing === "new" && (
          <QuestionForm type={exam.type} busy={busy} onSave={saveQuestion} onCancel={() => setEditing(null)} />
        )}

        {exam.questions.map((q, i) =>
          editing === q.id ? (
            <QuestionForm
              key={q.id}
              type={exam.type}
              initial={q}
              busy={busy}
              onSave={saveQuestion}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <div key={q.id} className="space-y-1">
              <QuestionView question={q} index={i} />
              {editable && (
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => setEditing(q.id)}>
                    <Pencil className="h-4 w-4 mr-1" />
                    {t("edit")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    className="text-destructive"
                    onClick={() => {
                      if (window.confirm(t("teacher.q.confirmDelete"))) {
                        run(() => teacherApi.deleteQuestion(q.id), t("teacher.saved"))
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 mr-1" />
                    {t("delete")}
                  </Button>
                </div>
              )}
            </div>
          ),
        )}
      </div>
    </div>
  )
}
