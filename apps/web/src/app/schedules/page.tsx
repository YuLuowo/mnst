import { SchedulesView } from "@/components/schedules/schedules-view";
import { SITE_URL, fetchSchedules } from "@/lib/api";
import { buildPageOg } from "@/lib/seo";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "怪物彈珠降臨時間表｜台服 UTC+8 絕級排程",
  description:
    "即時同步怪物彈珠超絕、爆絕、轟絕、黎絕降臨排程，自動換算台灣時間（UTC+8）並支援一鍵加入 Google 行事曆。",
  alternates: { canonical: `${SITE_URL}/schedules` },
  ...buildPageOg({
    path: "/schedules",
    title: "絕級降臨排程（台灣時間）",
    subtitle: "即時同步超絕、爆絕、轟絕、黎絕降臨時間，對應台服時間 UTC+8。",
    tag: "降臨排程",
  }),
};

export default async function SchedulesPage() {
  const schedules = await fetchSchedules("all", 100).catch(() => []);
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "怪物彈珠絕級降臨排程（台灣時間）",
    url: `${SITE_URL}/schedules`,
    numberOfItems: Math.min(schedules.length, 20),
    itemListElement: schedules.slice(0, 20).map((s, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `${s.difficulty ? `[${s.difficulty}] ` : ""}${s.monster?.name ?? s.questName ?? `No.${s.monsterNumber}`}`,
      url: `${SITE_URL}/monsters/${s.monsterNumber}`,
    })),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Structured ItemList JSON-LD for SEO
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />
      <div className="mb-8 border-b border-zinc-200 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          絕級降臨排程
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          所有時間皆已自動由日本時間（JST）換算為台灣時間（UTC+8），點擊角色可查看完整圖鑑與對應陷阱。
        </p>
      </div>

      <SchedulesView schedules={schedules} initialNow={Date.now()} />
    </div>
  );
}
