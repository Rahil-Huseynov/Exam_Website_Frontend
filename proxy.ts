
import { NextRequest, NextResponse } from "next/server"

const LOCALES = ["az", "en", "ru"] as const
const DEFAULT_LOCALE = "az"

type Locale = (typeof LOCALES)[number]

function getLocaleFromPathname(pathname: string): Locale | null {
  const firstSegment = pathname.split("/").filter(Boolean)[0]

  if (LOCALES.includes(firstSegment as Locale)) {
    return firstSegment as Locale
  }

  return null
}

function isStaticOrSystemPath(pathname: string): boolean {
  return (
    pathname.startsWith("/_next/") ||
    pathname === "/_next" ||
    pathname.startsWith("/api/") ||
    pathname === "/api" ||
    pathname.startsWith("/maintenance/") ||
    pathname === "/maintenance" ||
    pathname === "/favicon.ico" ||
    pathname === "/favicon.png" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/manifest.webmanifest"
  )
}

function isPaymentCallbackPath(pathname: string): boolean {
  return (
    pathname === "/payment-success" ||
    pathname === "/payment-error" ||
    pathname === "/az/payment-success" ||
    pathname === "/az/payment-error" ||
    pathname === "/en/payment-success" ||
    pathname === "/en/payment-error" ||
    pathname === "/ru/payment-success" ||
    pathname === "/ru/payment-error"
  )
}

function createLocaleHeaders(
  req: NextRequest,
  locale: Locale,
  originalPathname: string
): Headers {
  const headers = new Headers(req.headers)

  headers.set("x-locale", locale)
  headers.set("x-original-pathname", originalPathname)

  return headers
}

async function isMaintenanceEnabled(): Promise<boolean> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL

  if (!API_URL) return false

  try {
    const response = await fetch(`${API_URL}/feature/maintenance`, {
      cache: "no-store",
    })

    if (!response.ok) return false

    const data: { key?: string; enabled?: boolean } =
      await response.json()

    return data.enabled === true
  } catch (error) {
    console.error("Maintenance check failed:", error)
    return false
  }
}

export async function proxy(req: NextRequest) {
  const pathname = req.nextUrl.pathname

  // Static and system routes
  if (isStaticOrSystemPath(pathname)) {
    return NextResponse.next()
  }

  // Maintenance page must always remain accessible
  if (pathname === "/maintenance" || pathname.startsWith("/maintenance/")) {
    return NextResponse.next()
  }

  // Payment callbacks
  if (isPaymentCallbackPath(pathname)) {
    const locale = getLocaleFromPathname(pathname) ?? DEFAULT_LOCALE

    const headers = createLocaleHeaders(req, locale, pathname)

    return NextResponse.next({
      request: { headers },
    })
  }

  // Maintenance check
  const maintenanceEnabled = await isMaintenanceEnabled()

  if (maintenanceEnabled) {
    const maintenanceUrl = req.nextUrl.clone()
    maintenanceUrl.pathname = "/maintenance"
    maintenanceUrl.search = ""

    return NextResponse.redirect(maintenanceUrl)
  }

  // Detect locale
  const locale = getLocaleFromPathname(pathname)

  // Redirect unlocalized routes to default locale
  if (!locale) {
    const url = req.nextUrl.clone()

    url.pathname =
      pathname === "/"
        ? `/${DEFAULT_LOCALE}`
        : `/${DEFAULT_LOCALE}${pathname}`

    return NextResponse.redirect(url)
  }

  // Preserve original pathname for metadata
  const headers = createLocaleHeaders(req, locale, pathname)

  // Remove locale prefix for internal routing
  const internalPathname = pathname.replace(
    new RegExp(`^/${locale}(?=/|$)`),
    ""
  )

  const url = req.nextUrl.clone()

  url.pathname = internalPathname || "/"

  return NextResponse.rewrite(url, {
    request: { headers },
  })
}

export const config = {
  matcher: [
    "/((?!_next/|api/|favicon.ico|favicon.png|robots.txt|sitemap.xml|manifest.webmanifest).*)",
  ],
}

