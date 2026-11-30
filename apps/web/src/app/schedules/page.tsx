import { SchedulesView } from "@/components/schedules/schedules-view";
import { SITE_URL, fetchSchedules } from "@/lib/api";
import type { Metadata } from "next";

export const revalidate = 180;

export const metadata: Metadata = {
  title: "絕級降臨排程（台灣時間 UTC+8）",
  description:
    "即時同步怪物彈珠超絕、爆絕、轟絕、黎絕降臨排程，自動換算台灣時間（UTC+8）並支援一鍵加入 Google 行事曆。",
  alternates: { canonical: `${SITE_URL}/schedules` },
};

export default async function SchedulesPage() {
  const schedules = await fetchSchedules("all", 100);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 border-b border-zinc-200 pb-6">
        <p className="text-xs font-medium tracking-wider text-zinc-400 uppercase">
          DESCEND SCHEDULE · TAIWAN TIME (UTC+8)
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          絕級降臨排程
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          所有時間皆已自動由日本時間（JST）換算為台灣時間（UTC+8），點擊角色可查看完整圖鑑與對應陷阱。
        </p>
      </div>

      <SchedulesView schedules={schedules} />
    </div>
  );
}
