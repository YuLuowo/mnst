import { TeamBuilderClient } from "@/components/team-builder/team-builder-client";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_URL } from "@/lib/api";
import { buildPageOg, buildSoftwareAppJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "怪物彈珠隊伍編成｜4 人作業分享與 PNG 圖卡生成",
  description:
    "自由挑選 4 隻怪物彈珠角色、填寫果實與攻略備註，免登入即可透過專屬網址或 PNG 圖卡分享通關作業。",
  alternates: { canonical: `${SITE_URL}/team-builder` },
  ...buildPageOg({
    path: "/team-builder",
    title: "隊伍編成與作業分享",
    subtitle: "挑選 4 人隊伍並標註果實與攻略備註，一鍵生成分享連結或 PNG 作業圖卡。",
    tag: "攻略工具",
  }),
};

export default function TeamBuilderPage() {
  const appJsonLd = buildSoftwareAppJsonLd({
    name: "MNST 怪物彈珠隊伍編成與作業分享器",
    description: "線上挑選 4 人隊伍、填寫果實與攻略備註並匯出分享網址或 PNG 作業圖卡。",
    path: "/team-builder",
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
          隊伍編成與作業分享
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          挑選 4 隻角色並記錄果實與打法備註，一鍵複製分享連結或匯出隊伍圖卡分享給隊友。
        </p>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <TeamBuilderClient />
      </Suspense>
    </div>
  );
}
