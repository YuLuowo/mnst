import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { OwnedToggleButton } from "@/components/monsters/owned-toggle-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SITE_URL, fetchMonsterByNumber } from "@/lib/api";
import { formatTaiwanTime, resolveMonsterImage } from "@/lib/utils";
import { ArrowLeft, CalendarClock, ExternalLink, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ number: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { number: rawNumber } = await params;
  const num = Number.parseInt(rawNumber, 10);
  if (!Number.isFinite(num)) return { title: "找不到怪物" };

  const monster = await fetchMonsterByNumber(num);
  if (!monster) return { title: `找不到怪物 #${num}` };

  const name = monster.name ?? `No.${monster.number}`;
  const abilitiesText = monster.abilities.length > 0 ? monster.abilities.join("、") : "無主要陷阱";
  const description = `${name}（圖鑑編號 #${monster.number}）：${monster.element ?? ""}屬性、${monster.battleType ?? ""}、${monster.evolution ?? ""}。對應陷阱：${abilitiesText}。查看完整被動技能、SS 與降臨排程。`;

  return {
    title: `${name} (#${monster.number}) 圖鑑・被動技能・對應陷阱`,
    description,
    alternates: { canonical: `${SITE_URL}/monsters/${monster.number}` },
    openGraph: {
      title: `${name} (#${monster.number}) | MNST 怪物彈珠圖鑑`,
      description,
      url: `${SITE_URL}/monsters/${monster.number}`,
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} (#${monster.number}) | MNST 怪物彈珠圖鑑`,
      description,
    },
  };
}

export default async function MonsterDetailPage({ params }: PageProps) {
  const { number: rawNumber } = await params;
  const num = Number.parseInt(rawNumber, 10);
  if (!Number.isFinite(num)) notFound();

  const monster = await fetchMonsterByNumber(num);
  if (!monster) notFound();

  const name = monster.name ?? `No.${monster.number}`;
  const img = resolveMonsterImage(monster.cdnImageUrl, monster.sourceImageUrl);
  const similarAbilitiesHref =
    monster.abilities.length > 0
      ? `/monsters?searched=1&abilities=${encodeURIComponent(monster.abilities.join(","))}`
      : "/monsters";

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "首頁", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "怪物圖鑑", item: `${SITE_URL}/monsters` },
          {
            "@type": "ListItem",
            position: 3,
            name: `${name} (#${monster.number})`,
            item: `${SITE_URL}/monsters/${monster.number}`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: `${name}（#${monster.number}）對應哪些陷阱？`,
            acceptedAnswer: {
              "@type": "Answer",
              text:
                monster.abilities.length > 0
                  ? `${name} 對應的主要陷阱包含：${monster.abilities.join("、")}。`
                  : `${name} 目前圖鑑紀錄無主要陷阱對應。`,
            },
          },
          {
            "@type": "Question",
            name: `${name} 的屬性、擊種與入手方式為何？`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `${name} 為${monster.element ?? "未知"}屬性、${monster.battleType ?? "未知"}型態（${monster.evolution ?? "未知"}），入手方式：${monster.obtainMethod ?? "未標示"}。`,
            },
          },
        ],
      },
    ],
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Structured Breadcrumb + FAQ JSON-LD for SEO/GEO
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <div className="mb-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-zinc-600">
          <Link href="/monsters">
            <ArrowLeft className="h-4 w-4" />
            返回圖鑑篩選
          </Link>
        </Button>
      </div>

      {/* Header & Answer-First GEO Summary */}
      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <MonsterAvatar src={img} alt={name} size="lg" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-zinc-500">NO.{monster.number}</span>
              {monster.element ? <Badge variant="default">{monster.element}屬性</Badge> : null}
              {monster.battleType ? <Badge variant="secondary">{monster.battleType}</Badge> : null}
              {monster.evolution ? <Badge variant="outline">{monster.evolution}</Badge> : null}
              {monster.star ? <Badge variant="outline">★{monster.star}</Badge> : null}
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">{name}</h1>
            <div className="flex flex-wrap gap-2 pt-1">
              <OwnedToggleButton monsterNumber={monster.number} />
              {monster.abilities.length > 0 ? (
                <Button asChild size="sm">
                  <Link href={similarAbilitiesHref}>
                    <Search className="h-3.5 w-3.5" />
                    搜尋同陷阱組合替代角
                  </Link>
                </Button>
              ) : null}
              {monster.sourceUrl ? (
                <Button asChild variant="outline" size="sm">
                  <a href={monster.sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" />
                    查看 Wiki 原始條目
                  </a>
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Structured Definition List for GEO / Quick Scan */}
        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-zinc-100 pt-5 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-zinc-400">入手方式</dt>
            <dd className="mt-1 font-medium text-zinc-900">{monster.obtainMethod ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">分類</dt>
            <dd className="mt-1 font-medium text-zinc-900">{monster.category ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">基本情報</dt>
            <dd className="mt-1 font-medium text-zinc-900">
              {monster.info.length > 0 ? monster.info.join(" / ") : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">最後同步</dt>
            <dd className="mt-1 font-mono text-xs text-zinc-600">
              {formatTaiwanTime(monster.lastSyncedAt)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Abilities & Passives */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">對應陷阱</CardTitle>
          </CardHeader>
          <CardContent>
            {monster.abilities.length === 0 ? (
              <p className="text-sm text-zinc-500">無主要陷阱對應紀錄</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {monster.abilities.map((ab) => (
                  <Link
                    key={ab}
                    href={`/monsters?searched=1&abilities=${encodeURIComponent(ab)}`}
                    className="rounded-md border border-zinc-900 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
                  >
                    {ab}
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">完整被動技能</CardTitle>
          </CardHeader>
          <CardContent>
            {monster.passives.length === 0 ? (
              <p className="text-sm text-zinc-500">無被動技能資料</p>
            ) : (
              <ul className="flex flex-wrap gap-1.5">
                {monster.passives.map((passive) => (
                  <li
                    key={passive}
                    className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs text-zinc-800"
                  >
                    {passive}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Strike Shot */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="text-base">Strike Shot (SS)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-zinc-700">
            {monster.strikeShot ?? "尚未收錄 SS 技能說明"}
          </p>
        </CardContent>
      </Card>

      {/* EX Quests & Upcoming Schedules */}
      {(monster.exQuests.length > 0 || monster.upcomingSchedules.length > 0) && (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {monster.exQuests.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">EX 關卡歸屬</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {monster.exQuests.map((ex) => (
                  <Badge key={ex.id} variant="default">
                    {ex.category} EX
                  </Badge>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {monster.upcomingSchedules.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CalendarClock className="h-4 w-4" />
                  近期降臨時間（UTC+8）
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {monster.upcomingSchedules.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-lg border border-zinc-200 px-3 py-2 text-xs"
                  >
                    <span className="font-mono text-zinc-700">{formatTaiwanTime(s.startAt)}</span>
                    {s.difficulty ? <Badge variant="secondary">{s.difficulty}</Badge> : null}
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}
    </div>
  );
}
