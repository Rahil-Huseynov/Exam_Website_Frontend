"use client"
import type React from "react"
import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { BookOpen, FilePlus2, LayoutDashboard, Menu, Wallet, X } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { Navbar } from "@/components/navbar"
import { Spinner } from "@/components/teacher/shared"
import "../admin/admin-theme.css"

export default function TeacherShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const router = useRouter()
  const pathname = usePathname() || ""
  const [menuOpen, setMenuOpen] = useState(false)
  const allowed = user?.role === "teacher"

  useEffect(() => {
    if (!loading && !allowed) router.replace(user ? `/${locale}/dashboard` : `/${locale}/login`)
  }, [loading, allowed, user?.id, locale, router])

  useEffect(() => setMenuOpen(false), [pathname])

  if (loading || !allowed) return <Spinner />

  const current = pathname.replace(/^\/(az|en|ru)(?=\/|$)/, "")
  const links = [
    { href: "/teacher", label: t("teacher.nav.overview"), icon: LayoutDashboard, active: current === "/teacher" },
    {
      href: "/teacher/exams",
      label: t("teacher.nav.exams"),
      icon: BookOpen,
      active: current.startsWith("/teacher/exams") && current !== "/teacher/exams/new",
    },
    { href: "/teacher/exams/new", label: t("createExam"), icon: FilePlus2, active: current === "/teacher/exams/new" },
    { href: "/teacher/earnings", label: t("teacher.nav.earnings"), icon: Wallet, active: current === "/teacher/earnings" },
  ]
  const active = links.find((l) => l.active) ?? links[0]
  const ActiveIcon = active.icon

  return (
    <div className="admin-shell min-h-screen">
      <Navbar />
      <div className="flex w-full flex-col lg:flex-row">
        <aside className="admin-sidebar lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] lg:w-64 lg:shrink-0 lg:overflow-y-auto">
          <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-5 lg:py-5">
            <div className="min-w-0">
              <div className="truncate text-base font-bold text-white">{t("teacher.panel")}</div>
              <div className="truncate text-xs text-slate-400">{user?.email}</div>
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
          <nav className={`${menuOpen ? "flex" : "hidden"} flex-col gap-1 px-3 pb-5 lg:flex`}>
            {links.map(({ href, label, icon: Icon, active: isActive }) => (
              <Link
                key={href}
                href={`/${locale}${href}`}
                aria-current={isActive ? "page" : undefined}
                data-state={isActive ? "active" : "inactive"}
                className="admin-nav-item flex items-center text-sm"
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{label}</span>
              </Link>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 px-3 py-5 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <header className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25">
                <ActiveIcon className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{active.label}</h1>
                <p className="text-sm text-muted-foreground">{t("teacher.panel")}</p>
              </div>
            </header>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
