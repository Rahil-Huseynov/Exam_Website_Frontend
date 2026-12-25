
"use client"

import { use, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { api } from "@/lib/api"

import { ToastContainer, toast } from "react-toastify"
import "react-toastify/dist/ReactToastify.css"

import { Navbar } from "@/components/navbar"
import ExamTokenRunner from "@/components/exam-token-runner"
import { Card, CardContent } from "@/components/ui/card"
import { useAuth } from "@/contexts/auth-context"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"

type AnyParams = Promise<Record<string, string | undefined>>

type AttemptResult = {
  attemptId: string
  bankId: string
}

export default function ExamTokenPage({
  params,
}: {
  params: AnyParams
}) {
  const p = use(params)
  const token = String(p.token || "")

  const router = useRouter()
  const { user, loading: authLoading, refreshUser } = useAuth()
  const { locale } = useLocale()
  const { t } = useTranslation(locale)

  const [attemptId, setAttemptId] = useState("")
  const [loading, setLoading] = useState(true)
  const [guardEnabled, setGuardEnabled] = useState(false)

  const allowingRef = useRef(false)
  const refreshedOnceRef = useRef(false)
  const redirectedRef = useRef(false)

  const guardEnabledRef = useRef(false)
  const tRef = useRef(t)
  const refreshUserRef = useRef(refreshUser)

  const initializationRef = useRef<{
    key: string
    promise: Promise<AttemptResult>
  } | null>(null)

  // Keep the latest functions without restarting effects.
  tRef.current = t
  refreshUserRef.current = refreshUser
  guardEnabledRef.current = guardEnabled

  const confirmLeave = () => {
    if (allowingRef.current) return true

    return window.confirm(
      tRef.current("exam.leave_confirm")
    )
  }

  const guardedReplace = (url: string) => {
    if (allowingRef.current) {
      router.replace(url)
      return
    }

    if (!guardEnabledRef.current) {
      router.replace(url)
      return
    }

    const ok = confirmLeave()

    if (!ok) return

    allowingRef.current = true
    guardEnabledRef.current = false
    setGuardEnabled(false)

    router.replace(url)
  }

  // Enable navigation protection after an attempt is available.
  useEffect(() => {
    if (attemptId) {
      setGuardEnabled(true)
    }
  }, [attemptId])

  // Prevent accidental tab close or page reload during the exam.
  useEffect(() => {
    if (!guardEnabled) return

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ""
    }

    window.addEventListener("beforeunload", handleBeforeUnload)

    return () => {
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload
      )
    }
  }, [guardEnabled])

  // Handle browser back button.
  useEffect(() => {
    if (!guardEnabled) return

    history.pushState(
      { examNavigationGuard: true },
      "",
      window.location.href
    )

    const handlePopState = () => {
      const ok = confirmLeave()

      if (ok) {
        allowingRef.current = true
        guardEnabledRef.current = false
        setGuardEnabled(false)
        history.back()
      } else {
        history.pushState(
          { examNavigationGuard: true },
          "",
          window.location.href
        )
      }
    }

    window.addEventListener("popstate", handlePopState)

    return () => {
      window.removeEventListener(
        "popstate",
        handlePopState
      )
    }
  }, [guardEnabled])

  // Protect internal navigation links during the exam.
  useEffect(() => {
    if (!guardEnabled) return

    const onClickCapture = (e: MouseEvent) => {
      if (allowingRef.current) return
      if (e.button !== 0) return

      if (
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return
      }

      const target = e.target as HTMLElement | null
      if (!target) return

      const anchor = target.closest("a") as HTMLAnchorElement | null
      if (!anchor) return

      const href = anchor.getAttribute("href") || ""

      if (!href || href.startsWith("#")) return
      if (anchor.target === "_blank") return
      if (/^(https?:|mailto:|tel:)/i.test(href)) return

      const ok = confirmLeave()

      if (!ok) {
        e.preventDefault()
        e.stopPropagation()
        return
      }

      allowingRef.current = true
      guardEnabledRef.current = false
      setGuardEnabled(false)
    }

    document.addEventListener(
      "click",
      onClickCapture,
      true
    )

    return () => {
      document.removeEventListener(
        "click",
        onClickCapture,
        true
      )
    }
  }, [guardEnabled])

  // Initialize the exam attempt.
  useEffect(() => {
    if (authLoading) return

    if (!user?.id) {
      if (!redirectedRef.current) {
        redirectedRef.current = true

        toast.error(tRef.current("examTokenNotLoggedIn"))
        guardedReplace(`/${locale}/login`)
      }

      setLoading(false)
      return
    }

    if (!token) {
      if (!redirectedRef.current) {
        redirectedRef.current = true

        toast.error(tRef.current("examTokenMissing"))
        guardedReplace(`/${locale}/dashboard`)
      }

      setLoading(false)
      return
    }

    let cancelled = false

    const userId = Number(user.id)
    const initializationKey = `${userId}:${token}`

    async function initializeAttempt() {
      try {
        setLoading(true)

        // Reuse an existing initialization request if one is running.
        let initialization = initializationRef.current

        if (
          !initialization ||
          initialization.key !== initializationKey
        ) {
          const promise = (async (): Promise<AttemptResult> => {
            const storedBankId = window.sessionStorage.getItem(
              `exam_token_bank_${token}`
            )

            if (!storedBankId) {
              throw new Error(
                tRef.current("examTokenBankMissingSession")
              )
            }

            const attemptKey = `exam_attempt_${token}`

            let existingAttemptId =
              window.sessionStorage.getItem(attemptKey)

            // Fallback for older tokens without a stored attempt.
            if (!existingAttemptId) {
              const created = await api.createAttemptWithToken(
                String(storedBankId),
                userId,
                token
              )

              existingAttemptId = String(
                (created as any).attemptId || ""
              )

              if (existingAttemptId) {
                window.sessionStorage.setItem(
                  attemptKey,
                  existingAttemptId
                )
              }
            }

            if (!existingAttemptId) {
              throw new Error(
                tRef.current("examTokenAttemptIdMissing")
              )
            }

            return {
              attemptId: existingAttemptId,
              bankId: String(storedBankId),
            }
          })()

          initialization = {
            key: initializationKey,
            promise,
          }

          initializationRef.current = initialization
        }

        const result = await initialization.promise

        if (cancelled) return

        setAttemptId(result.attemptId)

        if (!refreshedOnceRef.current) {
          refreshedOnceRef.current = true

          void refreshUserRef.current()
        }
      } catch (error: any) {
        if (cancelled) return

        toast.error(
          error?.message ||
            tRef.current("examTokenStartFail")
        )

        if (!redirectedRef.current) {
          redirectedRef.current = true
          guardedReplace(`/${locale}/dashboard`)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void initializeAttempt()

    return () => {
      cancelled = true
    }
  }, [authLoading, user?.id, token, locale])

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-blue-50 to-cyan-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      <Navbar />

      <ToastContainer
        position="top-right"
        autoClose={2200}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="colored"
      />

      <main className="container mx-auto px-4 py-8">
        {loading ? (
          <Card className="backdrop-blur-xl bg-white/85 dark:bg-gray-950/80 border-white/20 shadow-2xl">
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              {t("loadingText")}
            </CardContent>
          </Card>
        ) : !attemptId ? (
          <Card className="backdrop-blur-xl bg-white/85 dark:bg-gray-950/80 border-white/20 shadow-2xl">
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              {t("attemptNotCreated")}
            </CardContent>
          </Card>
        ) : (
          <ExamTokenRunner
            attemptId={attemptId}
            userId={user!.id}
            onFinished={() => {
              allowingRef.current = true
              guardEnabledRef.current = false
              setGuardEnabled(false)
            }}
          />
        )}
      </main>
    </div>
  )
}
