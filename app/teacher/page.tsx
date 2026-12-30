"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { teacherApi, type TeacherOverview } from "@/lib/teacher-api"
import { money, Spinner, StatCard } from "@/components/teacher/shared"
import { Button } from "@/components/ui/button"
import { BookOpen, DollarSign, ShoppingCart, Users, Wallet, Plus } from "lucide-react"

export default function TeacherOverviewPage() {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const [data, setData] = useState<TeacherOverview | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    teacherApi
      .overview()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Spinner />
  if (!data) return null

  const examCount = Object.values(data.exams).reduce((a, b) => a + (b ?? 0), 0)

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-3">
        <StatCard tone="indigo" label={t("teacher.stats.students")} value={data.students} icon={<Users className="h-4 w-4" />} />
        <StatCard tone="sky" label={t("teacher.stats.sales")} value={data.sales} icon={<ShoppingCart className="h-4 w-4" />} />
        <StatCard tone="indigo" label={t("teacher.stats.exams")} value={examCount} icon={<BookOpen className="h-4 w-4" />} />
        <StatCard tone="emerald" label={t("teacher.stats.earned")} value={money(data.earned)} icon={<DollarSign className="h-4 w-4" />} />
        <StatCard tone="emerald" label={t("teacher.stats.paid")} value={money(data.paid)} icon={<DollarSign className="h-4 w-4" />} />
        <StatCard tone="amber" label={t("teacher.stats.available")} value={money(data.available)} icon={<Wallet className="h-4 w-4" />} />
      </div>
      <p className="text-sm text-muted-foreground">{t("teacher.stats.share", { percent: data.sharePercent })}</p>
      <div className="flex flex-wrap gap-3">
        <Button asChild className="bg-purple-600 hover:bg-purple-700 text-white">
          <Link href={`/${locale}/teacher/exams/new`}>
            <Plus className="h-4 w-4 mr-1" />
            {t("createExam")}
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href={`/${locale}/teacher/earnings`}>{t("teacher.withdraw.request")}</Link>
        </Button>
      </div>
    </div>
  )
}
