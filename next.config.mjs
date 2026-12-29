
// Local development only: when the API runs on http://localhost, the CSP has to allow it.
// For a real (https) API these lists are empty and the headers stay exactly as before.
const localApi = [
  ...new Set(
    [process.env.NEXT_PUBLIC_API_URL, process.env.NEXT_PUBLIC_API_URL_FOR_IMAGE]
      .map((url) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(?=\/|$)/.exec(url ?? "")?.[0])
      .filter(Boolean),
  ),
]
const localSources = localApi.map((origin) => ` ${origin}`).join("")

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },

  images: {
    unoptimized: true,
  },

  poweredByHeader: false,

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, no-cache, must-revalidate, max-age=0",
          },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline'",
              `img-src 'self' data: blob: https:${localSources}`,
              "font-src 'self' data: https:",
              `connect-src 'self' https:${localSources}`,
              "media-src 'self' blob: https:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
              "frame-src 'self' https:",
              "worker-src 'self' blob:",
              "manifest-src 'self'",
              ...(localApi.length ? [] : ["upgrade-insecure-requests"]),
            ].join("; "),
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Cross-Origin-Opener-Policy",
            value: "same-origin",
          },
          {
            key: "Permissions-Policy",
            value:
              "camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=(), magnetometer=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          {
            key: "Cross-Origin-Resource-Policy",
            value: "same-origin",
          },
        ],
      },
    ]
  },
}

export default nextConfig
