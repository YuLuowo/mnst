import { CheckerClient } from "@/components/checker/checker-client";
import { SITE_URL, fetchExQuests, fetchQuestTiers } from "@/lib/api";
import { buildPageOg, buildSoftwareAppJsonLd } from "@/lib/seo";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "怪物彈珠檢核表｜所持角色 Box & 破界星墓制霸進度",
  description:
    "免登入即可紀錄破界星墓與 EX 關卡通關/極運進度、建立個人所持角色 Box，並一鍵匯出進度圖卡。",
  alternates: { canonical: `${SITE_URL}/checker` },
  ...buildPageOg({
    path: "/checker",
    title: "所持 Box & 制霸檢核表",
    subtitle: "紀錄破界星墓 15 關通關與 EX 制霸進度、管理角色 Box 並匯出分享圖卡。",
    tag: "攻略工具",
  }),
};

export default async function CheckerPage() {
  const [questTiers, exQuests] = await Promise.all([
    fetchQuestTiers().catch(() => ({})),
    fetchExQuests().catch(() => ({})),
  ]);
  const appJsonLd = buildSoftwareAppJsonLd({
    name: "MNST 所持角色 Box & 破界星墓制霸檢核表",
    description:
      "記錄怪物彈珠破界星墓與 EX 關卡通關／極運進度、管理個人所持角色 Box 並支援 Discord 雲端同步與圖卡匯出。",
    path: "/checker",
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
          所持角色 Box & 制霸檢核表
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          免登入即可紀錄破界星墓、EX 關卡制霸進度與個人角色
          Box（資料自動保存於本機瀏覽器），並可匯出進度圖卡分享。
        </p>
      </div>

      <CheckerClient questTiers={questTiers} exQuests={exQuests} />
    </div>
  );
}
