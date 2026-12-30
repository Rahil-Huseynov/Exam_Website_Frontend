"use client"

import React, { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"

import { Navbar } from "@/components/navbar"
import { PublicNavbar } from "@/components/public-navbar"
import { useAuth } from "@/contexts/auth-context"
import { useLocale } from "@/contexts/locale-context"
import { useTranslation } from "@/lib/i18n"

type Locale = "az" | "en" | "ru"

function isValidLocale(
  value: string | null
): value is Locale {
  return (
    value === "az" ||
    value === "en" ||
    value === "ru"
  )
}

export default function PaymentSuccessClient() {
  const { locale: currentLocale } = useLocale()
  const { user } = useAuth()

  const searchParams = useSearchParams()
  const router = useRouter()

  const [paymentLocale, setPaymentLocale] =
    useState<Locale | null>(null)

  const [seconds, setSeconds] = useState(5)
  const [allowed, setAllowed] = useState(false)

  /*
   * ----------------------------------------
   * 1. PAYMENT LANGUAGE
   * ----------------------------------------
   */

  useEffect(() => {
    const savedLocale =
      localStorage.getItem("payment_locale")

    if (isValidLocale(savedLocale)) {
      setPaymentLocale(savedLocale)
    } else {
      setPaymentLocale(currentLocale)
    }
  }, [currentLocale])

  useEffect(() => {
    if (!paymentLocale) {
      return
    }

    const currentPath =
      window.location.pathname

    const expectedPath =
      `/${paymentLocale}/payment-success`

    if (currentPath !== expectedPath) {
      router.replace(expectedPath)
    }
  }, [paymentLocale, router])



  const locale =
    paymentLocale ?? currentLocale

  const { t } =
    useTranslation(locale)

  useEffect(() => {
    return () => {
      try {
        sessionStorage.clear()
      } catch {
      }
    }
  }, [])

  /*
   * ----------------------------------------
   * 3. PAYMENT ACCESS CHECK
   * ----------------------------------------
   */

  useEffect(() => {
    if (!paymentLocale) {
      return
    }

    const orderId =
      searchParams.get("order_id") ??
      searchParams.get("orderId") ??
      searchParams.get("order")

    let foundKey: string | null = null

    try {
      if (orderId) {
        const orderKey =
          `payment_token:${orderId}`

        if (
          sessionStorage.getItem(
            orderKey
          )
        ) {
          foundKey = orderKey
        }
      }

      if (
        !foundKey &&
        sessionStorage.getItem(
          "payment_token"
        )
      ) {
        foundKey = "payment_token"
      }
    } catch {
      foundKey = null
    }

    if (!foundKey) {
      router.replace(
        user
          ? `/${locale}/dashboard`
          : `/${locale}/`
      )

      return
    }

    setAllowed(true)
  }, [
    paymentLocale,
    searchParams,
    router,
    user,
    locale,
  ])

  /*
   * ----------------------------------------
   * 4. AUTO REDIRECT
   * ----------------------------------------
   */

  useEffect(() => {
    if (!allowed || !paymentLocale) {
      return
    }

    const interval = setInterval(() => {
      setSeconds((s) =>
        Math.max(0, s - 1)
      )
    }, 1000)

    const timeout = setTimeout(() => {
      router.push(
        `/${locale}/dashboard`
      )
    }, 5000)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [
    allowed,
    paymentLocale,
    router,
    locale,
  ])

  if (!paymentLocale || !allowed) {
    return null
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {user ? (
        <Navbar />
      ) : (
        <PublicNavbar />
      )}

      <div className="containerspecific">
        <div className="card">
          <div className="icon-wrapper success">
            <svg
              className="icon"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <h1>
            {t("payment.success.title")}
          </h1>

          <p>
            {t(
              "payment.success.description"
            )}
          </p>

          <span className="badge success">
            {t(
              "payment.success.badge"
            )}
          </span>

          <p className="redirect-text">
            {t("payment.redirect", {
              seconds,
            })}
          </p>
        </div>
      </div>

      <style jsx>{`
        .containerspecific {
          flex: 1;
          display: flex;
          justify-content: center;
          align-items: center;
          background: var(--background);
          padding: 40px 20px;
        }

        .card {
          background: #ffffff;
          border-radius: 20px;
          padding: 56px 48px;
          max-width: 520px;
          text-align: center;
          color: #1f2937;
          box-shadow:
            0 20px 60px rgba(0, 0, 0, 0.12),
            0 0 1px rgba(0, 0, 0, 0.06);
          border: 1px solid
            rgba(255, 255, 255, 0.8);
          animation: fadeIn 0.6s ease-out;
        }

        .redirect-text {
          margin-top: 18px;
          font-size: 14px;
          color: #6b7280;
        }

        .icon-wrapper {
          display: flex;
          justify-content: center;
          margin-bottom: 24px;
          position: relative;
        }

        .icon-wrapper.success::before {
          content: "";
          position: absolute;
          inset: -8px;
          background: linear-gradient(
            135deg,
            rgba(34, 197, 94, 0.15),
            rgba(34, 197, 94, 0.05)
          );
          border-radius: 50%;
          filter: blur(24px);
        }

        .icon {
          width: 56px;
          height: 56px;
          color: #22c55e;
          position: relative;
          z-index: 1;
        }

        h1 {
          font-size: 32px;
          font-weight: 600;
          margin-bottom: 16px;
          color: #111827;
        }

        p {
          font-size: 16px;
          line-height: 1.6;
          color: #6b7280;
          margin-bottom: 28px;
        }

        .badge {
          display: inline-block;
          margin-top: 8px;
          padding: 8px 16px;
          border-radius: 9999px;
          font-size: 13px;
          font-weight: 600;
        }

        .badge.success {
          background: #dcfce7;
          color: #166534;
          border: 1px solid #86efac;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(12px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
          :global(.dark) .containerspecific { background: var(--background); }
          :global(.dark) .card { background: var(--card); color: var(--card-foreground); border-color: var(--border); }
          :global(.dark) .card h1, :global(.dark) .card h2, :global(.dark) .card h3 { color: var(--card-foreground); }
          :global(.dark) .card p { color: var(--muted-foreground); }
        `}</style>
    </div>
  )
}