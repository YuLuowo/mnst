import { ExCounterClient } from "@/components/tools/ex-counter-client";
import { SITE_URL, fetchExQuests } from "@/lib/api";
import { buildPageOg, buildSoftwareAppJsonLd } from "@/lib/seo";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "怪物彈珠 EX 周回計數器｜繁中統計・長條圖・PNG 匯出",
  description:
    "怪物彈珠 EX 關卡周回計數器：追蹤破界星墓、天魔的孤城、禁忌之獄、超絕/爆絕 EX 出現次數、連續未出場數、極運進度、至寶與結算加倍發動率、歷次間隔場數長條圖並一鍵匯出戰績 PNG。",
  alternates: { canonical: `${SITE_URL}/tools/ex-counter` },
  ...buildPageOg({
    path: "/tools/ex-counter",
    title: "EX 周回計數器",
    subtitle:
      "追蹤 EX 總周回數、連續未出、出現率、至寶／結算加倍與歷次間隔長條圖，支援 Discord Bot 同步。",
    tag: "攻略工具",
  }),
};

export default async function ExCounterPage() {
  const exQuests = await fetchExQuests().catch(() => ({}));
  const appJsonLd = buildSoftwareAppJsonLd({
    name: "MNST 怪物彈珠 EX 周回計數器",
    description:
      "繁體中文怪物彈珠 EX 關卡周回與出現率計數器，支援至寶與結算加倍統計、長條圖、PNG 匯出及 Discord Bot 雲端同步。",
    path: "/tools/ex-counter",
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Structured SoftwareApplication JSON-LD
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }}
      />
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
