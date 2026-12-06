import type { MetadataRoute } from 'next'
import { missions, SITE_URL } from '@/data/portfolio'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: 'monthly', priority: 1 },
    ...missions.map((m) => ({
      url: `${SITE_URL}/missions/${m.id}`,
      changeFrequency: 'yearly' as const,
      priority: m.featured ? 0.8 : 0.6,
    })),
  ]
}
