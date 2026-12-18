import { GITHUB_ISSUES_URL, fetchScrapeRuns } from "@/lib/api";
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
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/monsters" className="hover:text-zinc-950">
            怪物彈珠圖鑑
          </Link>
          <Link href="/schedules" className="hover:text-zinc-950">
            降臨排程
          </Link>
          <Link href="/zekkyu" className="hover:text-zinc-950">
            絕級一覽
          </Link>
          <Link href="/quests" className="hover:text-zinc-950">
            高難度總覽
          </Link>
          <Link href="/events" className="hover:text-zinc-950">
            聯動與活動
          </Link>
          <Link href="/bot" className="font-medium text-zinc-700 hover:text-zinc-950">
            Discord Bot
          </Link>
          <span className="hidden text-zinc-300 sm:inline">|</span>
          <Link href="/terms" className="hover:text-zinc-950">
            服務條款
          </Link>
          <Link href="/privacy" className="hover:text-zinc-950">
            隱私權政策
          </Link>
          <a
            href={GITHUB_ISSUES_URL}
            target="_blank"
            rel="noreferrer"
            className="hover:text-zinc-950"
          >
            問題回報
          </a>
          <Link href="/llms.txt" className="hover:text-zinc-950">
            llms.txt
          </Link>
        </div>
      </div>
    </footer>
  );
}
