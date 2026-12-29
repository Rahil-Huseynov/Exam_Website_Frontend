"use client"

import { toastError } from "@/lib/toast"
import { useEffect, useState } from "react"
import "./admin-theme.css"
import { useAuth } from "@/contexts/auth-context"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { useRouter } from "next/navigation"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { UniversitiesTab } from "@/components/admin/universities-tab"
import { SubjectsTab } from "@/components/admin/subjects-tab"
import { ExamsTab } from "@/components/admin/exams-tab"
import { BalanceTopUpTab } from "@/components/admin/balance-topup-tab"
import { AdminsTab } from "@/components/admin/admins-tab"

import {
  Users, BookOpen, DollarSign, FileText, ClipboardCheck, GraduationCap, Building2, Library, Wallet,
  ShieldCheck, Newspaper, ScrollText, BarChart3, FileInput, FilePlus2, Settings, Menu, X, type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import AdminNewsPage from "@/components/admin/news-tab"
import { LogsTab } from "@/components/admin/logs-tab"
import { ResultsTab } from "@/components/admin/results-tab"
import PdfConverterPage from "@/components/admin/pdfconverter"
import PDFCreatorPage from "@/components/admin/pdf-creator"
import SettingsPage from "@/components/admin/settings"
import AdminUsersTab from "@/components/admin/users-tab"
import { ModerationTab } from "@/components/admin/moderation-tab"
import { TeachersTab } from "@/components/admin/teachers-tab"
import { api, Starts } from "@/lib/api"
import { Navbar } from "@/components/navbar"
import { PublicNavbar } from "@/components/public-navbar"



export default function AdminPage() {
  const { user, loading } = useAuth()
  const { locale, setLocale } = useLocale()
  const { t } = useTranslation(locale)
  const router = useRouter()


  const [stats, setStats] = useState<Starts | null>(null)
  const [statsLoading, setStatsLoading] = useState(false)
  const [section, setSection] = useState("exams")
  const [menuOpen, setMenuOpen] = useState(false)

  const loadStarts = async () => {
    try {
      setStatsLoading(true)
      const res = await api.getDataStarts()

      setStats(res)

    } catch (e: any) {
      toastError(t("errAdminsLoad"))
    } finally {
      setStatsLoading(false)
    }
  }

  useEffect(() => {
    loadStarts()
  }, [])

  const logout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken")
    }
    window.location.href = `/${locale}/login`
  }

  useEffect(() => {
    if (!loading && user && user.role !== "admin" && user.role !== "superadmin") {
      router.push(`/${locale}/dashboard`)
    }
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-cyan-50">
        <main className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
          </div>
        </main>
      </div>
    )
  }

  if (!user || (user.role !== "admin" && user.role !== "superadmin")) {
    return null
  }
  const isSuperAdmin = user?.role === "superadmin"

  type NavItem = { value: string; label: string; icon: LucideIcon; superOnly?: boolean }
  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: t("adminNav.learning"),
      items: [
        { value: "exams", label: t("manageExams"), icon: BookOpen },
        { value: "moderation", label: t("teacher.moderation.tab"), icon: ClipboardCheck },
        { value: "universities", label: t("manageUniversities"), icon: Building2, superOnly: true },
        { value: "subjects", label: t("manageSubjects"), icon: Library, superOnly: true },
        { value: "results", label: t("resultsTitle"), icon: BarChart3 },
      ],
    },
    {
      title: t("adminNav.people"),
      items: [
        { value: "teachers", label: t("teacher.admin.tab"), icon: GraduationCap },
        { value: "users", label: t("users.title"), icon: Users, superOnly: true },
        { value: "admin", label: t("adminsTitle"), icon: ShieldCheck, superOnly: true },
        { value: "balance", label: t("balance"), icon: Wallet, superOnly: true },
      ],
    },
    {
      title: t("adminNav.tools"),
      items: [
        { value: "news", label: t("news"), icon: Newspaper },
        { value: "pdfconverter", label: t("pdf.title"), icon: FileInput },
        { value: "pdfcreator", label: t("pdfcreator"), icon: FilePlus2 },
      ],
    },
    {
      title: t("adminNav.system"),
      items: [
        { value: "logs", label: t("logsTitle"), icon: ScrollText, superOnly: true },
        { value: "settings", label: t("settings"), icon: Settings, superOnly: true },
      ],
    },
  ]
  const visible = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.superOnly || isSuperAdmin) }))
    .filter((g) => g.items.length)
  const active = visible.flatMap((g) => g.items).find((i) => i.value === section)
  const ActiveIcon = active?.icon ?? BookOpen

  const cards: { label: string; hint: string; value: React.ReactNode; icon: LucideIcon; tone: string }[] = [
    { label: t("totalUsers"), hint: t("adminCardUsersHint"), value: stats?.totalUsers, icon: Users, tone: "indigo" },
    { label: t("totalExams"), hint: t("adminCardExamsHint"), value: stats?.totalExams, icon: BookOpen, tone: "sky" },
    { label: t("totalRevenue"), hint: t("adminCardRevenueHint"), value: stats ? `${stats.totalRevenue} AZN` : undefined, icon: DollarSign, tone: "emerald" },
    { label: t("examsTaken"), hint: t("adminCardTakenHint"), value: stats?.totalAttempts, icon: FileText, tone: "amber" },
  ]

  return (
    <div className="admin-shell min-h-screen">
      {user ? <Navbar /> : <PublicNavbar />}

      <Tabs
        orientation="vertical"
        value={section}
        onValueChange={(value) => {
          setSection(value)
          setMenuOpen(false)
        }}
        className="flex w-full flex-col gap-0 lg:flex-row"
      >
        <aside className="admin-sidebar lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] lg:w-64 lg:shrink-0 lg:overflow-y-auto">
          <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-5 lg:py-5">
            <div className="min-w-0">
              <div className="truncate text-base font-bold text-white">{t("adminPanel")}</div>
              <div className="truncate text-xs text-slate-400">{user.email}</div>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm text-white lg:hidden"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              {t("adminNav.menu")}
            </button>
          </div>
          <TabsList className={`${menuOpen ? "flex" : "hidden"} h-auto w-full flex-col items-stretch justify-start gap-1 rounded-none bg-transparent px-3 pb-5 lg:flex`}>
            {visible.map((group) => (
              <div key={group.title} role="presentation" className="flex flex-col gap-1">
                <div className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {group.title}
                </div>
                {group.items.map(({ value, label, icon: Icon }) => (
                  <TabsTrigger key={value} value={value} className="admin-nav-item">
                    <Icon className="h-4 w-4" />
                    <span className="truncate">{label}</span>
                  </TabsTrigger>
                ))}
              </div>
            ))}
          </TabsList>
        </aside>

        <main className="min-w-0 flex-1 px-3 py-5 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25">
                  <ActiveIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{active?.label}</h1>
                  <p className="text-sm text-muted-foreground">{t("systemOverview")}</p>
                </div>
              </div>
              <span className="rounded-full border bg-card px-3 py-1 text-xs font-medium capitalize">{user.role}</span>
            </header>

            {isSuperAdmin && (
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                {cards.map(({ label, hint, value, icon: Icon, tone }) => (
                  <div key={label} className="rounded-2xl border bg-card p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</span>
                      <span className={`admin-tone admin-tone-${tone}`}>
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <div className="mt-2 text-xl font-bold tabular-nums sm:text-2xl">{statsLoading ? "…" : value}</div>
                    <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="min-w-0">
            <TabsContent value="exams" className="overflow-x-auto">
              <ExamsTab />
            </TabsContent>

            <TabsContent value="moderation" className="overflow-x-auto">
              <ModerationTab />
            </TabsContent>

            <TabsContent value="teachers" className="overflow-x-auto">
              <TeachersTab />
            </TabsContent>

            <TabsContent value="universities" className="overflow-x-auto">
              <UniversitiesTab />
            </TabsContent>

            <TabsContent value="subjects" className="overflow-x-auto">
              <SubjectsTab />
            </TabsContent>

            <TabsContent value="balance" className="overflow-x-auto">
              <BalanceTopUpTab />
            </TabsContent>

            <TabsContent value="admin" className="overflow-x-auto">
              <AdminsTab />
            </TabsContent>

            <TabsContent value="users" className="overflow-x-auto">
              <AdminUsersTab />
            </TabsContent>

            <TabsContent value="news" className="overflow-x-auto">
              <AdminNewsPage />
            </TabsContent>

            <TabsContent value="logs" className="overflow-x-auto">
              <LogsTab />
            </TabsContent>

            <TabsContent value="results" className="overflow-x-auto">
              <ResultsTab />
            </TabsContent>

            <TabsContent value="pdfconverter" className="overflow-x-auto">
              <PdfConverterPage />
            </TabsContent>

            <TabsContent value="pdfcreator" className="overflow-x-auto">
              <PDFCreatorPage />
            </TabsContent>

            <TabsContent value="settings" className="overflow-x-auto">
              <SettingsPage />
            </TabsContent>
            </div>
          </div>
        </main>
      </Tabs>
    </div>
  )
}
