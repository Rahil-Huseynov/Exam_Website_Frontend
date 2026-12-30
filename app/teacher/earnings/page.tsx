"use client"
import type React from "react"
import { useCallback, useEffect, useState } from "react"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { teacherApi, type TeacherOverview, type Withdrawal } from "@/lib/teacher-api"
import { money, PayoutStatusBadge, Spinner, StatCard } from "@/components/teacher/shared"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toastSuccess } from "@/lib/toast"
import { Clock, DollarSign, Wallet } from "lucide-react"

export default function TeacherEarningsPage() {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const [data, setData] = useState<TeacherOverview | null>(null)
  const [items, setItems] = useState<Withdrawal[]>([])
  const [amount, setAmount] = useState("")
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const [overview, withdrawals] = await Promise.all([teacherApi.overview(), teacherApi.withdrawals()])
    setData(overview)
    setItems(withdrawals)
  }, [])

  useEffect(() => {
    load()
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [load])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    try {
      setBusy(true)
      await teacherApi.requestWithdrawal(Number(amount))
      setAmount("")
      toastSuccess(t("teacher.withdraw.sent"))
      await load()
    } catch {
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Spinner />
  if (!data) return null

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-3">
        <StatCard tone="emerald" label={t("teacher.stats.available")} value={money(data.available)} icon={<Wallet className="h-4 w-4" />} />
        <StatCard tone="amber" label={t("teacher.stats.pending")} value={money(data.pending)} icon={<Clock className="h-4 w-4" />} />
        <StatCard tone="indigo" label={t("teacher.stats.paid")} value={money(data.paid)} icon={<DollarSign className="h-4 w-4" />} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("teacher.withdraw.request")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">{t("teacher.withdraw.card", { last4: data.cardLast4 })}</p>
          <form onSubmit={submit} className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="space-y-2">
              <Label htmlFor="amount">{t("teacher.withdraw.amount")}</Label>
              <Input
                id="amount"
                type="number"
                required
                min="1"
                step="0.01"
                max={data.available}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={busy || data.available < 1} className="bg-purple-600 hover:bg-purple-700 text-white">
              {t("teacher.withdraw.request")}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("teacher.withdraw.history")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {items.length === 0 && <p className="text-sm text-muted-foreground">{t("teacher.withdraw.empty")}</p>}
          {items.map((w) => (
            <div key={w.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3">
              <div>
                <div className="font-semibold">{money(w.amount)}</div>
                <div className="text-xs text-muted-foreground">{new Date(w.createdAt).toLocaleString(locale)}</div>
                {w.note && <div className="text-sm">{w.note}</div>}
              </div>
              <PayoutStatusBadge status={w.status} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
