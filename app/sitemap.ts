
import type { MetadataRoute } from "next"

const BASE_URL = "https://imtahanver.net"

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || ""
).replace(/\/+$/, "")

const LOCALES = ["az", "en", "ru"] as const

type Locale = (typeof LOCALES)[number]

type PublicNewsItem = {
  id: string
  title: string
  content: string
  imageUrl?: string | null
  isPublished: boolean
  publishedAt?: string | null
  createdAt: string
  updatedAt: string
  lang: Locale
}

const PUBLIC_PAGES = [
  {
    path: "",
    changeFrequency: "daily" as const,
    priority: 1,
  },
  {
    path: "/about",
    changeFrequency: "monthly" as const,
    priority: 0.8,
  },
  {
    path: "/contact",
    changeFrequency: "monthly" as const,
    priority: 0.8,
  },
  {
    path: "/faq",
    changeFrequency: "weekly" as const,
    priority: 0.8,
  },
  {
    path: "/news",
    changeFrequency: "daily" as const,
    priority: 0.9,
  },
  {
    path: "/privacy",
    changeFrequency: "yearly" as const,
    priority: 0.3,
  },
  {
    path: "/terms",
    changeFrequency: "yearly" as const,
    priority: 0.3,
  },
]

async function getNews(): Promise<PublicNewsItem[]> {
  if (!API_URL) {
    console.warn("Sitemap: NEXT_PUBLIC_API_URL is not configured.")
    return []
  }

  try {
    const response = await fetch(`${API_URL}/news`, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      next: {
        revalidate: 3600,
        tags: ["sitemap-news"],
      },
    })

    if (!response.ok) {
      console.error(
        `Sitemap news API returned status: ${response.status}`
      )
      return []
    }

    const data = await response.json()

    const items: unknown[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.items)
        ? data.items
        : []

    return items.filter(
      (item): item is PublicNewsItem => {
        if (!item || typeof item !== "object") {
          return false
        }

        const newsItem = item as PublicNewsItem

        return (
          typeof newsItem.id === "string" &&
          newsItem.id.length > 0 &&
          newsItem.isPublished !== false
        )
      }
    )
  } catch (error) {
    console.error("Sitemap news fetch failed:", error)
    return []
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const staticPages: MetadataRoute.Sitemap = LOCALES.flatMap(
    (locale) =>
      PUBLIC_PAGES.map((page) => ({
        url: `${BASE_URL}/${locale}${page.path}`,
        lastModified: now,
        changeFrequency: page.changeFrequency,
        priority: page.priority,
      }))
  )

  const news = await getNews()

  const newsPages: MetadataRoute.Sitemap = news.flatMap(
    (item) => {
      const encodedId = encodeURIComponent(item.id)

      const lastModified =
        item.updatedAt ||
        item.publishedAt ||
        item.createdAt ||
        now.toISOString()

      return LOCALES.map((locale) => ({
        url: `${BASE_URL}/${locale}/news/${encodedId}`,
        lastModified: new Date(lastModified),
        changeFrequency: "weekly" as const,
        priority: 0.8,
      }))
    }
  )

  return [...staticPages, ...newsPages]
}
