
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
    pathname === "/manifest.webmanifest" ||

    /\.(?:png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|eot|pdf|mp4|webm)$/i.test(pathname)
  )
}

function isMaintenanceExemptPath(pathname: string): boolean {
  const pathWithoutLocale =
    pathname.replace(/^\/(az|en|ru)(?=\/|$)/, "") || "/"

  return (
    pathWithoutLocale === "/maintenance" ||
    pathWithoutLocale.startsWith("/maintenance/") ||
    pathWithoutLocale === "/login" ||
    pathWithoutLocale === "/admin" ||
    pathWithoutLocale.startsWith("/admin/")
  )
}

function isPaymentCallbackPath(pathname: string): boolean {
  const pathWithoutLocale =
    pathname.replace(/^\/(az|en|ru)(?=\/|$)/, "") || "/"

  return (
    pathWithoutLocale === "/payment-success" ||
    pathWithoutLocale === "/payment-error"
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

  if (!API_URL) {
    return false
  }

  try {
    const response = await fetch(
      `${API_URL}/feature/maintenance`,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      }
    )

    if (!response.ok) {
      return false
    }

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

  // Payment callbacks
  if (isPaymentCallbackPath(pathname)) {
    const headers = createLocaleHeaders(req, locale, pathname)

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

  // Maintenance pages, login and admin remain accessible
  if (!isMaintenanceExemptPath(pathname)) {
    const maintenanceEnabled = await isMaintenanceEnabled()

    if (maintenanceEnabled) {
      const maintenanceUrl = req.nextUrl.clone()

      maintenanceUrl.pathname = `/${locale}/maintenance`
      maintenanceUrl.search = ""

      return NextResponse.redirect(maintenanceUrl)
    }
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
