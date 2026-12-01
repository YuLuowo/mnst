import { MonsterSearchClient } from "@/components/monsters/monster-search-client";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_URL } from "@/lib/api";
import { buildPageOg } from "@/lib/seo";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "怪物圖鑑 & 多陷阱反查篩選",
  description:
    "依屬性、星等、擊種、進化型態與 11 種主要陷阱交集（AND）篩選 4,300+ 隻《怪物彈珠》繁體中文圖鑑角色。",
  alternates: { canonical: `${SITE_URL}/monsters` },
  ...buildPageOg({
    path: "/monsters",
    title: "怪物圖鑑與多陷阱篩選",
    subtitle: "依屬性、星等、擊種、進化型態與 11 種主要陷阱交集反查 4,300+ 隻繁中角色。",
    tag: "資料查詢",
  }),
};

export default function MonstersPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 border-b border-zinc-200 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          怪物圖鑑與多陷阱篩選
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          選擇欲查詢的屬性、擊種與對應陷阱，按下「開始搜尋」即可即時檢索符合所有條件的角色。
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
    </div>
  );
}
