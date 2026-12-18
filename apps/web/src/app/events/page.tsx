import { EventsClient } from "@/components/events/events-client";
import { Badge } from "@/components/ui/badge";
import { SITE_URL, fetchEvents } from "@/lib/api";
import { buildPageOg } from "@/lib/seo";
import type { Metadata } from "next";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "怪物彈珠聯動與活動一覽｜歷代合作與近期活動日曆",
  description:
    "整理《怪物彈珠》歷代聯動合作活動清單（依年份與作品搜尋）以及近期轉蛋、降臨、解禁與限定活動日曆。",
  alternates: { canonical: `${SITE_URL}/events` },
  ...buildPageOg({
    path: "/events",
    title: "怪物彈珠聯動與活動一覽",
    subtitle: "完整收錄歷代聯動合作清單與近期轉蛋、降臨、解禁活動日曆。",
    tag: "活動與聯動",
  }),
};

export default async function EventsPage() {
  const { calendarEvents, collabs } = await fetchEvents();
  const total = calendarEvents.length + collabs.length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 border-b border-zinc-200 pb-6">
        <div className="mb-2 flex items-center gap-2">
          <Badge variant="outline">活動與合作</Badge>
          {total > 0 ? (
            <Badge variant="secondary" className="font-mono">
              共 {total} 筆紀錄
            </Badge>
          ) : null}
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          怪物彈珠聯動與活動一覽
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          彙整歷代聯動合作作品與近期活動日曆，支援依年份、分類與關鍵字快速查詢。
        </p>
      </div>

      <EventsClient calendarEvents={calendarEvents} collabs={collabs} />
    </div>
  );
}
