import { FruitCalculatorClient } from "@/components/tools/fruit-calculator-client";
import { SITE_URL } from "@/lib/api";
import { buildPageOg, buildSoftwareAppJsonLd } from "@/lib/seo";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "怪物彈珠英雄果實計算機｜加擊疊加與重複偵測",
  description:
    "怪物彈珠 4 人隊伍英雄果實加擊計算機：自動計算同族、擊種、戰型加擊疊加總量並偵測重複無效果實。",
  alternates: { canonical: `${SITE_URL}/tools/fruits` },
  ...buildPageOg({
    path: "/tools/fruits",
    title: "英雄果實加擊計算機",
    subtitle: "自動計算 4 人隊伍的同族、擊種、戰型加擊疊加總量，並主動偵測重複無效配置。",
    tag: "攻略工具",
  }),
};

export default function FruitCalculatorPage() {
  const appJsonLd = buildSoftwareAppJsonLd({
    name: "MNST 怪物彈珠英雄果實加擊計算機",
    description: "計算 4 人隊伍同族、擊種、戰型加擊果實疊加量並偵測重複無效果實。",
    path: "/tools/fruits",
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
          英雄果實加擊計算機
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          設定 4 名隊員的種族、擊種、戰型與加擊果實，即時算出各自吃到的總加擊量並自動提示重複配置。
        </p>
      </div>

      <FruitCalculatorClient />
    </div>
  );
}
