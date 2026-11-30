import { fetchScrapeRuns } from "@/lib/api";
import { formatTaiwanTime } from "@/lib/utils";
import Link from "next/link";

export async function SiteFooter() {
  const runs = await fetchScrapeRuns();
  const latestSuccess = runs.find((run) => run.status === "SUCCESS");

  return (
    <footer className="border-t border-zinc-200 bg-zinc-50/60 pb-20 sm:pb-0">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-medium text-zinc-900">mnst.yuluowo.com — 怪物彈珠繁中資料平台</p>
          <p>
            資料來源整合自 BiliGame Wiki 與 GameWith，非 MIXI 官方網站。
            {latestSuccess?.finishedAt ? (
              <span className="ml-1 text-zinc-600">
                最後資料同步：{formatTaiwanTime(latestSuccess.finishedAt)} (UTC+8)
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/monsters" className="hover:text-zinc-950">
            圖鑑篩選
          </Link>
          <Link href="/schedules" className="hover:text-zinc-950">
            降臨排程
          </Link>
          <Link href="/quests" className="hover:text-zinc-950">
            破界星墓 / EX
          </Link>
          <Link href="/llms.txt" className="hover:text-zinc-950">
            llms.txt
          </Link>
        </div>
      </div>
    </footer>
  );
}
