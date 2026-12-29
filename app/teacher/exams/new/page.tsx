"use client"
import type React from "react"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { api, type Subject, type University } from "@/lib/api"
import { teacherApi } from "@/lib/teacher-api"
import { ExamFields, toExamPayload, type ExamForm } from "@/components/teacher/exam-fields"
import { localizedName } from "@/components/teacher/shared"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toastError, toastSuccess } from "@/lib/toast"

export default function NewTeacherExamPage() {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const router = useRouter()
  const [universities, setUniversities] = useState<University[]>([])
  const [subjects, setSubjects] = useState<Subject[]>([])
  const [universityId, setUniversityId] = useState("")
  const [subjectId, setSubjectId] = useState("")
  const [type, setType] = useState<"TEST" | "WRITING">("TEST")
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState<ExamForm>({
    title: "",
    year: String(new Date().getFullYear()),
    price: "5.00",
    questionCount: "25",
    durationMinutes: "60",
    random: true,
  })

  useEffect(() => {
    Promise.all([api.getUniversities(), api.getSubjects()])
      .then(([u, s]) => {
        setUniversities(u)
        setSubjects(s)
      })
      .catch(() => {})
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!universityId || !subjectId) return toastError(t("teacher.exam.pickBoth"))
    try {
      setBusy(true)
      const { id } = await teacherApi.createExam({ ...toExamPayload(form), universityId, subjectId, type })
      toastSuccess(t("teacher.exam.created"))
      router.push(`/${locale}/teacher/exams/${id}`)
    } catch {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("createExam")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <ExamFields form={form} onChange={(c) => setForm((f) => ({ ...f, ...c }))} disabled={busy} />
          <div className="space-y-2">
            <Label>{t("examtype")}</Label>
            <Select value={universityId} onValueChange={setUniversityId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("examtype")} />
              </SelectTrigger>
              <SelectContent>
                {universities.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {localizedName(u, locale)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t("subject")}</Label>
            <Select value={subjectId} onValueChange={setSubjectId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("subject")} />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {localizedName(s, locale)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t("teacher.exam.format")}</Label>
            <Select value={type} onValueChange={(v) => setType(v as "TEST" | "WRITING")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TEST">{t("examTypeTest")}</SelectItem>
                <SelectItem value="WRITING">{t("examTypeWritting")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Button type="submit" disabled={busy} className="bg-purple-600 hover:bg-purple-700 text-white">
              {busy ? t("processing") : t("createExam")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
