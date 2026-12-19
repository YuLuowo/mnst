import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { MonsterSearchClient } from "@/components/monsters/monster-search-client";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_URL, fetchLatestMonsters } from "@/lib/api";
import { buildPageOg } from "@/lib/seo";
import { resolveMonsterImage } from "@/lib/utils";
import { ABILITIES, ELEMENTS } from "@mnst/core";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "怪物彈珠圖鑑與多陷阱篩選｜9,300+ 全形態繁中角色查詢",
  description:
    "怪物彈珠繁體中文圖鑑查詢與多陷阱反查篩選：依屬性、星等、擊種、進化型態與 11 種主要陷阱交集（AND）快速檢索 9,300+ 隻全進化形態角色，亦支援繁中／日文名稱與編號搜尋。",
  alternates: { canonical: `${SITE_URL}/monsters` },
  ...buildPageOg({
    path: "/monsters",
    title: "怪物彈珠圖鑑與多陷阱篩選",
    subtitle: "依屬性、星等、擊種、進化型態與 11 種主要陷阱交集反查 9,300+ 隻全形態繁中角色。",
    tag: "怪物彈珠圖鑑",
  }),
};

export default async function MonstersPage() {
  const latestMonsters = await fetchLatestMonsters(12);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 border-b border-zinc-200 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          怪物彈珠圖鑑與多陷阱篩選
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          選擇欲查詢的屬性、擊種與對應陷阱，或輸入繁中／日文名稱與圖鑑編號，按下「開始搜尋」即可即時檢索符合所有條件的怪物彈珠角色。
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-4">
            <Skeleton className="h-72 w-full" />
          </div>
        }
      >
        <MonsterSearchClient />
      </Suspense>

      {/* SSR Latest Monsters & Quick Category Links for SEO Discovery */}
      {latestMonsters.length > 0 ? (
        <section className="mt-12 border-t border-zinc-200 pt-8">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight text-zinc-950">最新收錄怪物彈珠角色</h2>
            <span className="text-xs text-zinc-400">點擊直接查看完整立繪、數值與技能</span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {latestMonsters.map((m) => {
              const img = resolveMonsterImage(m.cdnImageUrl, m.sourceImageUrl);
              const name = m.name ?? `No.${m.number}`;
              return (
                <Link
                  key={m.number}
                  href={`/monsters/${m.number}`}
                  className="flex flex-col items-center rounded-2xl border border-zinc-200 bg-white p-3 text-center transition-colors hover:border-zinc-400 hover:bg-zinc-50/70"
                >
                  <MonsterAvatar src={img} alt={name} size="md" />
                  <p className="mt-2 line-clamp-1 text-xs font-semibold text-zinc-950">{name}</p>
                  <div className="mt-1 flex items-center gap-1">
                    {m.element ? (
                      <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                        {m.element}
                      </Badge>
                    ) : null}
                    <span className="font-mono text-[10px] text-zinc-400">#{m.number}</span>
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="mt-6 space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50/60 p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-zinc-500">依屬性快速瀏覽：</span>
              {ELEMENTS.map((elem) => (
                <Link
                  key={elem}
                  href={`/monsters?searched=1&element=${encodeURIComponent(elem)}`}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
                >
                  {elem}屬性角色
                </Link>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold text-zinc-500">依陷阱快速瀏覽：</span>
              {ABILITIES.map((ab) => (
                <Link
                  key={ab}
                  href={`/monsters?searched=1&abilities=${encodeURIComponent(ab)}`}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
                >
                  {ab}
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
