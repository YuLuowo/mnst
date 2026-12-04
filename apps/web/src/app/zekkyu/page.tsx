import { Badge } from "@/components/ui/badge";
import { ZekkyuQuestsClient } from "@/components/zekkyu/zekkyu-quests-client";
import { SITE_URL, fetchZekkyuQuests } from "@/lib/api";
import { buildPageOg } from "@/lib/seo";
import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";

export const revalidate = 60;

const GAMEWITH_SOURCE_URL = "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/21559";

export const metadata: Metadata = {
  title: "絕級關卡攻略一覽（黎絕・轟絕・爆絕・超絕・超絕廻）",
  description:
    "完整收錄《怪物彈珠》全部黎絕、轟絕、爆絕、超絕與超絕・廻絕級關卡清單，支援繁中／日文名稱與屬性快搜，點擊直接跳轉對應 GameWith 攻略頁。",
  alternates: { canonical: `${SITE_URL}/zekkyu` },
  ...buildPageOg({
    path: "/zekkyu",
    title: "絕級關卡攻略一覽",
    subtitle:
      "收錄全部黎絕、轟絕、爆絕、超絕與超絕・廻關卡，支援繁中／日文快搜並直連 GameWith 攻略。",
    tag: "絕級一覽",
  }),
};

export default async function ZekkyuPage() {
  const zekkyuQuests = await fetchZekkyuQuests();
  const allItems = Object.values(zekkyuQuests).flat();

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "怪物彈珠絕級關卡攻略一覽（黎絕 / 轟絕 / 爆絕 / 超絕 / 超絕・廻）",
    url: `${SITE_URL}/zekkyu`,
    numberOfItems: allItems.length,
    itemListElement: allItems.slice(0, 30).map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: `[${item.difficulty}] ${item.monster?.name ?? item.questName}`,
      url: item.guideUrl,
    })),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Structured ItemList JSON-LD
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />

      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge variant="outline">全難度收錄</Badge>
            {allItems.length > 0 ? (
              <Badge variant="secondary" className="font-mono">
                共 {allItems.length} 關
              </Badge>
            ) : null}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            絕級關卡一覽
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            完整整理黎絕、轟絕、爆絕、超絕與超絕・廻關卡，點擊任一卡片即可開啟對應 GameWith
            攻略頁，右側書本圖示可查看本站繁中圖鑑。
          </p>
        </div>

        <a
          href={GAMEWITH_SOURCE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950"
        >
          GameWith 總覽原頁
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <ZekkyuQuestsClient zekkyuQuests={zekkyuQuests} />
    </div>
  );
}
