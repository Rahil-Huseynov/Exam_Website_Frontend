"use client"
import type React from "react"
import { useCallback, useEffect, useState } from "react"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { useAuth } from "@/contexts/auth-context"
import { teacherAdminApi, type AdminWithdrawal, type TeacherDetail, type TeacherListItem } from "@/lib/teacher-api"
import { ExamStatusBadge, money, PayoutStatusBadge } from "@/components/teacher/shared"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toastError, toastSuccess } from "@/lib/toast"
import { DocumentPicker } from "./document-picker"
import { validateTeacher } from "./teacher-validation"

function RegisterTeacherForm({ onDone }: { onDone: () => void }) {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const [busy, setBusy] = useState(false)
  const [images, setImages] = useState<Record<"idFront" | "idBack" | "diploma", File[]>>({
    idFront: [],
    idBack: [],
    diploma: [],
  })

  const fields = [
    { name: "firstName", label: t("firstName"), type: "text" },
    { name: "lastName", label: t("lastName"), type: "text" },
    { name: "email", label: t("email"), type: "email" },
    { name: "password", label: t("password"), type: "password", minLength: 8 },
    { name: "fin", label: t("teacher.reg.fin"), type: "text", maxLength: 7 },
    { name: "idSerial", label: t("teacher.reg.idSerial"), type: "text", placeholder: "AA1234567" },
    { name: "phone", label: t("teacher.reg.phone"), type: "tel", placeholder: "+994501234567" },
    { name: "bankCard", label: t("teacher.reg.bankCard"), type: "text", placeholder: "0000 0000 0000 0000" },
  ]
  const documents = [
    { name: "idFront", label: t("teacher.reg.idFront") },
    { name: "idBack", label: t("teacher.reg.idBack") },
    { name: "diploma", label: t("teacher.reg.diploma") },
  ] as const

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const element = e.currentTarget
    const data = new FormData(element)
    const problem = validateTeacher(data)
    if (problem) {
      element.querySelector<HTMLInputElement>(`[name="${problem.field}"]`)?.focus()
      return toastError(t(problem.key))
    }
    if (!images.idFront.length || !images.diploma.length) return toastError(t("teacher.reg.imagesRequired"))
    documents.forEach(({ name }) => images[name].forEach((file) => data.append(name, file)))
    try {
      setBusy(true)
      await teacherAdminApi.register(data)
      element.reset()
      setImages({ idFront: [], idBack: [], diploma: [] })
      toastSuccess(t("teacher.reg.success"))
      onDone()
    } catch {
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("teacher.reg.title")}</CardTitle>
        <CardDescription>{t("teacher.reg.desc")}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate autoComplete="off" className="grid gap-4 md:grid-cols-2">
          {fields.map(({ label, ...field }) => (
            <div key={field.name} className="space-y-2">
              <Label htmlFor={`teacher-${field.name}`}>{label}</Label>
              <Input
                id={`teacher-${field.name}`}
                required
                autoComplete={field.type === "password" ? "new-password" : "off"}
                {...field}
              />
            </div>
          ))}
          {documents.map((d) => (
            <DocumentPicker
              key={d.name}
              id={`teacher-${d.name}`}
              label={d.label}
              files={images[d.name]}
              onChange={(files) => setImages((prev) => ({ ...prev, [d.name]: files }))}
            />
          ))}
          <div className="md:col-span-2">
            <Button type="submit" disabled={busy} className="bg-purple-600 hover:bg-purple-700 text-white">
              {busy ? t("processing") : t("register")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function Withdrawals({ version, onChange }: { version: number; onChange: () => void }) {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const [items, setItems] = useState<AdminWithdrawal[]>([])
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      setItems(await teacherAdminApi.withdrawals())
    } catch {}
  }, [])

  useEffect(() => {
    load()
  }, [load, version])

  async function act(action: () => Promise<unknown>) {
    try {
      setBusy(true)
      await action()
      toastSuccess(t("teacher.saved"))
    } catch {
    } finally {
      setBusy(false)
      onChange()
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("teacher.admin.withdrawals")}</CardTitle>
        <CardDescription>{t("teacher.admin.withdrawalsDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.length === 0 && <p className="text-sm text-muted-foreground">{t("teacher.withdraw.empty")}</p>}
        {items.map((w) => (
          <div key={w.id} className="flex flex-col gap-3 rounded-xl border p-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <div className="font-semibold">
                {w.teacherName} • {money(w.amount)}
              </div>
              <div className="text-sm text-muted-foreground">
                {w.email} • {t("teacher.reg.bankCard")}: <span className="font-mono select-all">{w.bankCard}</span>
              </div>
              <div className="text-xs text-muted-foreground">{new Date(w.createdAt).toLocaleString(locale)}</div>
              {w.note && <div className="text-sm">{w.note}</div>}
            </div>
            <div className="flex items-center gap-2">
              <PayoutStatusBadge status={w.status} />
              {w.status === "PENDING" && (
                <>
                  <Button
                    size="sm"
                    disabled={busy}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={() => {
                      if (window.confirm(t("teacher.admin.confirmPaid", { amount: money(w.amount), name: w.teacherName }))) {
                        act(() => teacherAdminApi.pay(w.id))
                      }
                    }}
                  >
                    {t("teacher.admin.markPaid")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => {
                      const note = window.prompt(t("teacher.moderation.reason"))
                      if (note !== null) act(() => teacherAdminApi.reject(w.id, note))
                    }}
                  >
                    {t("teacher.moderation.reject")}
                  </Button>
                </>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function TeacherDialog({ teacher, onClose }: { teacher: TeacherDetail | null; onClose: () => void }) {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const [preview, setPreview] = useState<{ url: string; label: string } | null>(null)

  // Object URLs hold the decrypted image in memory, so release them as soon as possible.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.url)
    }
  }, [preview])
  useEffect(() => setPreview(null), [teacher?.id])

  async function show(documentId: string, label: string) {
    try {
      const blob = await teacherAdminApi.document(documentId)
      setPreview({ url: URL.createObjectURL(blob), label })
    } catch {}
  }

  return (
    <Dialog
      open={!!teacher}
      onOpenChange={(v) => {
        if (!v) {
          setPreview(null)
          onClose()
        }
      }}
    >
      <DialogContent className="!w-[96vw] !max-w-3xl max-h-[92vh] overflow-y-auto content-start">
        {teacher && (
          <>
            <DialogHeader>
              <DialogTitle>
                {teacher.firstName} {teacher.lastName}
              </DialogTitle>
              <DialogDescription>{teacher.email}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              {[
                [t("teacher.reg.fin"), teacher.fin],
                [t("teacher.reg.idSerial"), teacher.idSerial],
                [t("teacher.reg.phone"), teacher.phone],
                [t("teacher.reg.bankCard"), teacher.bankCard],
                [t("teacher.stats.students"), teacher.students],
                [t("teacher.stats.earned"), money(teacher.earned)],
                [t("teacher.stats.paid"), money(teacher.paid)],
                [t("teacher.stats.available"), money(teacher.available)],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-lg border p-3">
                  <div className="text-muted-foreground">{label}</div>
                  <div className="font-semibold break-all">{value}</div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold">{t("teacher.admin.documents")}</h4>
              <div className="flex flex-wrap gap-2">
                {teacher.documents.map((d) => {
                  const base = t(
                    ({ ID_CARD_FRONT: "teacher.reg.idFront", ID_CARD_BACK: "teacher.reg.idBack", DIPLOMA: "teacher.reg.diploma" } as const)[d.type],
                  )
                  const same = teacher.documents.filter((x) => x.type === d.type)
                  const label = same.length > 1 ? `${base} ${same.indexOf(d) + 1}` : base
                  return (
                    <Button key={d.id} variant="outline" size="sm" onClick={() => show(d.id, label)}>
                      {label}
                    </Button>
                  )
                })}
              </div>
              {preview && <img src={preview.url} alt={preview.label} className="max-w-full rounded-lg border" />}
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold">{t("teacher.nav.exams")}</h4>
              {teacher.exams.map((e) => (
                <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2 text-sm">
                  <span>
                    {e.title} • {money(e.price)} • {t("teacher.stats.sales")}: {e.sales}
                  </span>
                  <ExamStatusBadge status={e.status} />
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold">{t("teacher.withdraw.history")}</h4>
              {teacher.withdrawals.map((w) => (
                <div key={w.id} className="flex items-center justify-between gap-2 rounded-lg border p-2 text-sm">
                  <span>
                    {money(w.amount)} • {new Date(w.createdAt).toLocaleDateString(locale)}
                  </span>
                  <PayoutStatusBadge status={w.status} />
                </div>
              ))}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Admins see the registration form only; superadmins also see teacher data and payouts. */
export function TeachersTab() {
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const { user } = useAuth()
  const isSuperAdmin = user?.role === "superadmin"
  const [teachers, setTeachers] = useState<TeacherListItem[]>([])
  const [search, setSearch] = useState("")
  const [detail, setDetail] = useState<TeacherDetail | null>(null)
  const [version, setVersion] = useState(0)

  const load = useCallback(async (q: string) => {
    try {
      setTeachers(await teacherAdminApi.list(q))
    } catch {}
  }, [])

  useEffect(() => {
    if (isSuperAdmin) load(search)
  }, [isSuperAdmin, version, load])

  const refresh = () => setVersion((v) => v + 1)

  return (
    <div className="space-y-6">
      <RegisterTeacherForm onDone={refresh} />
      {isSuperAdmin && (
        <>
          <Withdrawals version={version} onChange={refresh} />
          <Card>
            <CardHeader>
              <CardTitle>{t("teacher.admin.list")}</CardTitle>
              <form
                className="flex gap-2 pt-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  load(search)
                }}
              >
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("search")} />
                <Button type="submit" variant="outline">
                  {t("search")}
                </Button>
              </form>
            </CardHeader>
            <CardContent className="space-y-3">
              {teachers.length === 0 && <p className="text-sm text-muted-foreground">{t("teacher.admin.empty")}</p>}
              {teachers.map((x) => (
                <div key={x.id} className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-semibold">
                      {x.firstName} {x.lastName}
                    </div>
                    <div className="text-sm text-muted-foreground">{x.email}</div>
                    <div className="text-sm text-muted-foreground">
                      {t("teacher.stats.exams")}: {x.examCount} • {t("teacher.stats.students")}: {x.students} •{" "}
                      {t("teacher.stats.earned")}: {money(x.earned)} • {t("teacher.stats.available")}: {money(x.available)}
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() =>
                      teacherAdminApi
                        .detail(x.id)
                        .then(setDetail)
                        .catch(() => {})
                    }
                  >
                    {t("moreDetails")}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
          <TeacherDialog teacher={detail} onClose={() => setDetail(null)} />
        </>
      )}
    </div>
  )
}
