import { GITHUB_ISSUES_URL, GITHUB_REPO_URL, fetchScrapeRuns } from "@/lib/api";
import { formatTaiwanTime } from "@/lib/utils";
import { ExternalLink } from "lucide-react";
import Link from "next/link";

const FOOTER_DATA_LINKS = [
  { href: "/monsters", label: "怪物彈珠圖鑑" },
  { href: "/schedules", label: "絕級降臨排程" },
  { href: "/zekkyu", label: "絕級關卡一覽" },
  { href: "/quests", label: "高難度關卡總覽" },
  { href: "/events", label: "聯動與活動一覽" },
] as const;

const FOOTER_TOOL_LINKS = [
  { href: "/tools/ex-counter", label: "EX 周回計數器" },
  { href: "/checker", label: "Box & 制霸檢核表" },
  { href: "/team-builder", label: "隊伍編成與作業分享" },
  { href: "/tools/fruits", label: "英雄果實加擊計算機" },
] as const;

export async function SiteFooter() {
  const runs = await fetchScrapeRuns();
  const latestSuccess = runs.find((run) => run.status === "SUCCESS");

  return (
    <footer className="border-t border-zinc-200 bg-zinc-50/70 pb-24 md:pb-12">
      <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-16">
        {/* Main SaaS Multi-Column Grid */}
        <div className="grid grid-cols-2 gap-10 md:grid-cols-12 md:gap-8">
          {/* Brand & Status */}
          <div className="col-span-2 space-y-4 md:col-span-4 md:pr-6">
            <Link href="/" className="inline-flex items-center gap-3 font-bold tracking-wider">
              <img
                src="/icon.png"
                alt="MNST"
                className="h-9 w-9 rounded-xl object-cover shadow-xs ring-1 ring-black/5"
              />
              <span className="text-lg text-zinc-950">MNST</span>
            </Link>
            <p className="max-w-xs text-xs leading-relaxed text-zinc-500">
              專為繁體中文玩家打造的《怪物彈珠》資料查詢與攻略工具平台，整合全形態角色圖鑑、台服降臨排程、EX
              周回計數器、Discord Bot 與公開 REST API。
            </p>
            {latestSuccess?.finishedAt ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] text-zinc-600 shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>最後同步：{formatTaiwanTime(latestSuccess.finishedAt)} (UTC+8)</span>
              </div>
            ) : null}
          </div>

          {/* Data Links */}
          <div className="col-span-1 space-y-3 md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-950">資料查詢</h3>
            <ul className="space-y-2.5 text-xs text-zinc-500">
              {FOOTER_DATA_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="transition-colors hover:text-zinc-950">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Tool Links */}
          <div className="col-span-1 space-y-3 md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-950">攻略工具</h3>
            <ul className="space-y-2.5 text-xs text-zinc-500">
              {FOOTER_TOOL_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="transition-colors hover:text-zinc-950">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Ecosystem & Developers */}
          <div className="col-span-1 space-y-3 md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-950">生態與開發</h3>
            <ul className="space-y-2.5 text-xs text-zinc-500">
              <li>
                <Link
                  href="/bot"
                  className="font-medium text-zinc-700 transition-colors hover:text-zinc-950"
                >
                  Discord Bot
                </Link>
              </li>
              <li>
                <a
                  href="https://api.mnst.yuluowo.com/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-zinc-950"
                >
                  公開 REST API
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              </li>
              <li>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-zinc-950"
                >
                  GitHub 儲存庫
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              </li>
              <li>
                <Link href="/llms.txt" className="transition-colors hover:text-zinc-950">
                  llms.txt
                </Link>
              </li>
              <li>
                <Link href="/llms-full.txt" className="transition-colors hover:text-zinc-950">
                  llms-full.txt
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Support */}
          <div className="col-span-1 space-y-3 md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-950">條款與支援</h3>
            <ul className="space-y-2.5 text-xs text-zinc-500">
              <li>
                <Link href="/terms" className="transition-colors hover:text-zinc-950">
                  服務條款
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="transition-colors hover:text-zinc-950">
                  隱私權政策
                </Link>
              </li>
              <li>
                <a
                  href={GITHUB_ISSUES_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-zinc-950"
                >
                  問題回報
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Disclaimer Bar */}
        <div className="mt-12 flex flex-col gap-3 border-t border-zinc-200/80 pt-6 text-xs text-zinc-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} MNST (mnst.yuluowo.com). 非官方玩家自製開源專案。</p>
          <p>資料來源：BiliGame Wiki、GameWith｜《怪物彈珠》版權歸 MIXI, Inc. 所有。</p>
        </div>
      </div>
    </footer>
  );
}
