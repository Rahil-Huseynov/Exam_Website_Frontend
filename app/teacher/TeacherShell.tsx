"use client"
import type React from "react"
import { useEffect } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"
import { Navbar } from "@/components/navbar"
import { Spinner } from "@/components/teacher/shared"

export default function TeacherShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const { locale } = useLocale()
  const { t } = useTranslation(locale)
  const router = useRouter()
  const pathname = usePathname() || ""
  const allowed = user?.role === "teacher"

  useEffect(() => {
    if (!loading && !allowed) router.replace(user ? `/${locale}/dashboard` : `/${locale}/login`)
  }, [loading, allowed, user?.id, locale, router])

  if (loading || !allowed) return <Spinner />

  const current = pathname.replace(/^\/(az|en|ru)(?=\/|$)/, "")
  const links = [
    { href: "/teacher", label: t("teacher.nav.overview"), active: current === "/teacher" },
    { href: "/teacher/exams", label: t("teacher.nav.exams"), active: current.startsWith("/teacher/exams") },
    { href: "/teacher/earnings", label: t("teacher.nav.earnings"), active: current === "/teacher/earnings" },
  ]

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-6xl mx-auto px-3 sm:px-4 md:px-6 py-6 space-y-6">
        <div className="space-y-3">
          <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-purple-600 to-cyan-600 bg-clip-text text-transparent">
            {t("teacher.panel")}
          </h1>
          <nav className="flex gap-2 overflow-x-auto rounded-xl border border-purple-100 dark:border-purple-900/40 p-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={`/${locale}${l.href}`}
                className={`whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors ${l.active ? "bg-purple-600 text-white" : "hover:bg-muted"}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        {children}
      </main>
    </div>
  )
}
