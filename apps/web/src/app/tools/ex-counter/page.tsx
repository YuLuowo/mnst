import { ExCounterClient } from "@/components/tools/ex-counter-client";
import { SITE_URL, fetchExQuests } from "@/lib/api";
import type { Metadata } from "next";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "EX 關卡周回計數器",
  description:
    "怪物彈珠繁中 EX 關卡周回計數器：追蹤破界星墓、天魔的孤城、禁忌之獄、超絕/爆絕 EX 出現次數、連續未出場數、極運進度、至寶與結算加倍發動率、歷次間隔場數長條圖並一鍵匯出戰績 PNG。",
  alternates: { canonical: `${SITE_URL}/tools/ex-counter` },
};

export default async function ExCounterPage() {
  const exQuests = await fetchExQuests();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 border-b border-zinc-200 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          EX 周回計數器
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          記錄 EX
          關卡總場數、連續未出場數、累計運氣、至寶與結算加倍發動率，自動生成歷次出現間隔長條圖並支援匯出
          PNG 戰績圖卡。
        </p>
      </div>

      <ExCounterClient exQuests={exQuests} />
    </div>
  );
}
