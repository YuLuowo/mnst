import { CheckerClient } from "@/components/checker/checker-client";
import { SITE_URL, fetchExQuests, fetchQuestTiers } from "@/lib/api";
import type { Metadata } from "next";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "所持角色 Box & 破界星墓制霸檢核表",
  description:
    "免登入即可紀錄破界星墓與 EX 關卡通關/極運進度、建立個人所持角色 Box，並一鍵匯出進度圖卡。",
  alternates: { canonical: `${SITE_URL}/checker` },
};

export default async function CheckerPage() {
  const [questTiers, exQuests] = await Promise.all([fetchQuestTiers(), fetchExQuests()]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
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
