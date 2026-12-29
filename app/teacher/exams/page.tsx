"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { teacherApi, type TeacherExamRow } from "@/lib/teacher-api"
import { ExamStatusBadge, localizedName, money, Spinner } from "@/components/teacher/shared"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Plus } from "lucide-react"

export default function TeacherExamsPage() {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const [exams, setExams] = useState<TeacherExamRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    teacherApi
      .exams()
      .then(setExams)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button asChild className="bg-purple-600 hover:bg-purple-700 text-white">
          <Link href={`/${locale}/teacher/exams/new`}>
            <Plus className="h-4 w-4 mr-1" />
            {t("createExam")}
          </Link>
        </Button>
      </div>
      {loading ? (
        <Spinner />
      ) : exams.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{t("teacher.exams.empty")}</p>
      ) : (
        exams.map((e) => (
          <Card key={e.id}>
            <CardContent className="p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{e.title}</span>
                  <ExamStatusBadge status={e.status} />
                </div>
                <div className="text-sm text-muted-foreground">
                  {localizedName(e.university, locale)} • {localizedName(e.subject, locale)} • {e.year} • {money(e.price)}
                </div>
                <div className="text-sm text-muted-foreground">
                  {t("questions")}: {e.questionsTotal} • {t("teacher.stats.students")}: {e.students} •{" "}
                  {t("teacher.stats.earned")}: {money(e.earned)}
                </div>
                {e.status === "REJECTED" && e.rejectReason && (
                  <div className="text-sm text-red-600">
                    {t("teacher.exam.rejectReason")}: {e.rejectReason}
                  </div>
                )}
              </div>
              <Button asChild variant="outline">
                <Link href={`/${locale}/teacher/exams/${e.id}`}>{t("moreDetails")}</Link>
              </Button>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
