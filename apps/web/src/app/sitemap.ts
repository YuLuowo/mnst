import { API_BASE_URL, type PaginatedMonsters, SITE_URL } from "@/lib/api";
import type { MetadataRoute } from "next";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/monsters`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/schedules`,
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/zekkyu`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/quests`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/events`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/checker`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/team-builder`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/tools/fruits`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/tools/ex-counter`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/bot`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/terms`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/privacy`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  try {
    // 優先讀取全站輕量 Sitemap 端點（涵蓋全部 9,300+ 隻怪物）
    const sitemapRes = await fetch(`${API_BASE_URL}/monsters/sitemap`, {
      next: { revalidate: 3600 },
    });
    if (sitemapRes.ok) {
      const payload = (await sitemapRes.json()) as {
        data: Array<{ number: number; updatedAt: string }>;
      };
      const monsterRoutes: MetadataRoute.Sitemap = payload.data.map((m) => ({
        url: `${SITE_URL}/monsters/${m.number}`,
        lastModified: new Date(m.updatedAt),
        changeFrequency: "weekly",
        priority: 0.7,
      }));
      return [...staticRoutes, ...monsterRoutes];
    }

    // Fallback：若新端點尚未就緒則退回最新 100 隻
    const res = await fetch(`${API_BASE_URL}/monsters?limit=100&page=1`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return staticRoutes;
    const payload = (await res.json()) as PaginatedMonsters;

    const monsterRoutes: MetadataRoute.Sitemap = payload.data.map((m) => ({
      url: `${SITE_URL}/monsters/${m.number}`,
      lastModified: new Date(m.updatedAt),
      changeFrequency: "weekly",
      priority: 0.7,
    }));

    return [...staticRoutes, ...monsterRoutes];
  } catch {
    return staticRoutes;
  }
}
