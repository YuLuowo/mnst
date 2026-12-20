import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { OwnedToggleButton } from "@/components/monsters/owned-toggle-button";
import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SITE_URL, fetchMonsterByNumber } from "@/lib/api";
import { cn, formatTaiwanTime, resolveMonsterImage } from "@/lib/utils";
import {
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  Flame,
  GitBranch,
  Heart,
  Mic,
  Search,
  Sparkles,
  Swords,
  Zap,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export const revalidate = 600;

interface PageProps {
  params: Promise<{ number: string }>;
}

const ELEMENT_DOT_CLASS: Record<string, string> = {
  火: "bg-red-500",
  水: "bg-blue-500",
  木: "bg-emerald-500",
  光: "bg-amber-400",
  闇: "bg-purple-500",
  無: "bg-zinc-400",
};

const ELEMENT_BG_GLOW: Record<string, string> = {
  火: "from-red-50/90 via-white to-white",
  水: "from-blue-50/90 via-white to-white",
  木: "from-emerald-50/90 via-white to-white",
  光: "from-amber-50/90 via-white to-white",
  闇: "from-purple-50/90 via-white to-white",
};

function withUniqueKeys(items: string[]): Array<{ key: string; label: string }> {
  const counts = new Map<string, number>();
  return items.map((label) => {
    const seen = (counts.get(label) ?? 0) + 1;
    counts.set(label, seen);
    return { key: seen === 1 ? label : `${label}#${seen}`, label };
  });
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { number: rawNumber } = await params;
  const num = Number.parseInt(rawNumber, 10);
  if (!Number.isFinite(num)) return { title: "找不到角色" };

  const monster = await fetchMonsterByNumber(num);
  if (!monster) return { title: `找不到角色 #${num}` };

  const name = monster.name ?? `No.${monster.number}`;
  const jpSuffix = monster.jpName && monster.jpName !== name ? ` (${monster.jpName})` : "";
  const abilitiesText = monster.abilities.length > 0 ? monster.abilities.join("、") : "無主要陷阱";
  const bumpText = [monster.mainBump, monster.subBump].filter(Boolean).join(" / ");
  const description = `${name}${jpSuffix}（#${monster.number}）怪物彈珠圖鑑：${monster.element ?? ""}屬性、${monster.battleType ?? ""}、${monster.warType ?? monster.evolution ?? ""}。對應陷阱：${abilitiesText}。${bumpText ? `友情技：${bumpText}。` : ""}${monster.recommendedFruits ? `推薦果實：${monster.recommendedFruits}。` : ""}查看完整立繪、數值、SS 倍率與進化鏈。`;

  return {
    title: `${name}${jpSuffix} #${monster.number}｜怪物彈珠圖鑑・技能數值・推薦果實`,
    description,
    alternates: { canonical: `${SITE_URL}/monsters/${monster.number}` },
    openGraph: {
      title: `${name} (#${monster.number})｜怪物彈珠圖鑑 - MNST`,
      description,
      url: `${SITE_URL}/monsters/${monster.number}`,
    },
    twitter: {
      card: "summary_large_image",
      title: `${name} (#${monster.number})｜怪物彈珠圖鑑 - MNST`,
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
  const avatarImg = resolveMonsterImage(monster.cdnImageUrl, monster.sourceImageUrl);
  const artworkImg = monster.cdnArtworkUrl || monster.sourceArtworkUrl || null;
  const similarAbilitiesHref =
    monster.abilities.length > 0
      ? `/monsters?searched=1&abilities=${encodeURIComponent(monster.abilities.join(","))}`
      : "/monsters";

  const hasLvMaxStats = Boolean(monster.hp || monster.attack || monster.speed);
  const hasLv99Stats = Boolean(monster.hp99 || monster.attack99 || monster.speed99);
  const hasBumps = Boolean(monster.mainBump || monster.subBump);
  const hasSpecialSkills = Boolean(
    monster.connectSkill || monster.shotSkill || monster.assistSkill,
  );
  const gaugePassives = monster.gaugePassives ?? [];
  const evolutionChain = monster.evolutionChain ?? [];
  const glowClass =
    (monster.element && ELEMENT_BG_GLOW[monster.element]) || "from-zinc-50 via-white to-white";

  const faqEntries = [
    {
      "@type": "Question",
      name: `怪物彈珠 ${name}（#${monster.number}）對應哪些陷阱？`,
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
      name: `${name} 的屬性、戰型與入手方式為何？`,
      acceptedAnswer: {
        "@type": "Answer",
        text: `${name} 為${monster.element ?? "未知"}屬性、${monster.battleType ?? "未知"}、${monster.warType ?? "未知戰型"}（${monster.evolution ?? "未知形態"}），入手方式：${monster.obtainMethod ?? "未標示"}。`,
      },
    },
  ];

  if (monster.recommendedFruits) {
    faqEntries.push({
      "@type": "Question",
      name: `${name} 推薦配戴什麼英雄果實？`,
      acceptedAnswer: {
        "@type": "Answer",
        text: `${name} 推薦英雄果實為：${monster.recommendedFruits}${monster.heroSlots ? `（${monster.heroSlots}）` : ""}。`,
      },
    });
  }

  if (hasBumps) {
    faqEntries.push({
      "@type": "Question",
      name: `${name} 的友情技與威力是多少？`,
      acceptedAnswer: {
        "@type": "Answer",
        text: `主友情：${monster.mainBump ?? "無"}${monster.mainBumpPower ? `（威力 ${monster.mainBumpPower}）` : ""}；副友情：${monster.subBump ?? "無"}${monster.subBumpPower ? `（威力 ${monster.subBumpPower}）` : ""}。`,
      },
    });
  }

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "首頁", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "怪物彈珠圖鑑", item: `${SITE_URL}/monsters` },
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
        mainEntity: faqEntries,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Structured Breadcrumb + FAQ JSON-LD for SEO/GEO
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-zinc-600">
          <Link href="/monsters">
            <ArrowLeft className="h-4 w-4" />
            返回怪物彈珠圖鑑
          </Link>
        </Button>
        <span className="font-mono text-xs text-zinc-400">
          最後同步：{formatTaiwanTime(monster.detailSyncedAt ?? monster.lastSyncedAt)}
        </span>
      </div>

      {/* Hero: Artwork Showcase + Identity */}
      <section
        className={cn(
          "overflow-hidden rounded-3xl border border-zinc-200 bg-gradient-to-br p-6 shadow-2xs sm:p-8",
          glowClass,
        )}
      >
        <div className="grid items-center gap-8 md:grid-cols-12">
          {/* Artwork Stage */}
          <div className="flex flex-col items-center justify-center md:col-span-5">
            {artworkImg ? (
              <div className="relative flex aspect-square w-full max-w-[300px] items-center justify-center rounded-2xl border border-zinc-200/80 bg-white/80 p-4 shadow-xs backdrop-blur-xs">
                <img
                  src={artworkImg}
                  alt={`${name} 立繪`}
                  className="max-h-full max-w-full object-contain drop-shadow-sm"
                />
                <div className="absolute right-3 bottom-3 overflow-hidden rounded-xl border border-zinc-200 bg-white p-0.5 shadow-sm">
                  <MonsterAvatar src={avatarImg} alt={name} size="sm" />
                </div>
              </div>
            ) : (
              <MonsterAvatar src={avatarImg} alt={name} size="lg" />
            )}
          </div>

          {/* Identity & Actions */}
          <div className="min-w-0 space-y-4 md:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-zinc-950 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                NO.{monster.number}
              </span>
              {monster.element ? (
                <Badge variant="outline" className="gap-1.5 bg-white">
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      ELEMENT_DOT_CLASS[monster.element] ?? "bg-zinc-400",
                    )}
                  />
                  {monster.element}屬性
                </Badge>
              ) : null}
              {monster.battleType ? <Badge variant="secondary">{monster.battleType}</Badge> : null}
              {monster.warType ? <Badge variant="secondary">{monster.warType}</Badge> : null}
              {monster.evolution ? (
                <Badge variant="outline" className="bg-white">
                  {monster.evolution}
                </Badge>
              ) : null}
              {monster.star ? (
                <Badge variant="outline" className="bg-white">
                  ★{monster.star}
                </Badge>
              ) : null}
            </div>

            <div>
              <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl">
                {name}
              </h1>
              {monster.jpName && monster.jpName !== name ? (
                <p className="mt-1 text-sm font-medium text-zinc-500">{monster.jpName}</p>
              ) : null}
            </div>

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
                <Button asChild variant="outline" size="sm" className="bg-white">
                  <a href={monster.sourceUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Wiki 原條目
                  </a>
                </Button>
              ) : null}
            </div>

            {/* Evolution Chain Switcher */}
            {evolutionChain.length > 1 ? (
              <div className="rounded-2xl border border-zinc-200/80 bg-white/80 p-3.5">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
                  <GitBranch className="h-3.5 w-3.5" />
                  進化形態切換
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {evolutionChain.map((step) => {
                    const isCurrent = step.number === monster.number;
                    return (
                      <Link
                        key={step.number}
                        href={`/monsters/${step.number}`}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                          isCurrent
                            ? "border-zinc-950 bg-zinc-950 text-white"
                            : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400 hover:text-zinc-950",
                        )}
                      >
                        <span>{step.form}</span>
                        <span className="font-mono text-[10px] opacity-70">#{step.number}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Metadata Definition Grid */}
        <dl className="mt-7 grid grid-cols-2 gap-4 border-t border-zinc-200/70 pt-6 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-zinc-400">入手方式</dt>
            <dd className="mt-1 font-medium text-zinc-900">{monster.obtainMethod ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">分類 / 系列</dt>
            <dd className="mt-1 font-medium text-zinc-900">
              {monster.series || monster.category || "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">種族</dt>
            <dd className="mt-1 font-medium text-zinc-900">{monster.race ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">運氣技能</dt>
            <dd className="mt-1 font-medium text-zinc-900">{monster.luckSkill ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">英雄之證</dt>
            <dd className="mt-1 font-medium text-zinc-900">{monster.heroSlots ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">推薦英雄果實</dt>
            <dd className="mt-1 font-medium text-zinc-900">{monster.recommendedFruits ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">配音員 (CV)</dt>
            <dd className="mt-1 flex items-center gap-1 font-medium text-zinc-900">
              {monster.cv ? (
                <>
                  <Mic className="h-3.5 w-3.5 text-zinc-400" />
                  {monster.cv}
                </>
              ) : (
                "—"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-400">基本情報</dt>
            <dd className="mt-1 font-medium text-zinc-900">
              {monster.info.length > 0 ? monster.info.join(" / ") : "—"}
            </dd>
          </div>
        </dl>
      </section>

      {/* Stats Section */}
      {hasLvMaxStats || hasLv99Stats ? (
        <section className="mt-6 grid gap-4 sm:grid-cols-3">
          <SpotlightCard className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>HP（體力）</span>
              <Heart className="h-4 w-4 text-rose-500" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-zinc-950">
              {monster.hp ?? monster.hp99 ?? "—"}
            </p>
            {monster.hp && monster.hp99 && monster.hp !== monster.hp99 ? (
              <p className="mt-1 font-mono text-xs text-zinc-400">Lv.99：{monster.hp99}</p>
            ) : null}
          </SpotlightCard>

          <SpotlightCard className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>攻擊力</span>
              <Swords className="h-4 w-4 text-amber-500" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-zinc-950">
              {monster.attack ?? monster.attack99 ?? "—"}
            </p>
            {monster.attack && monster.attack99 && monster.attack !== monster.attack99 ? (
              <p className="mt-1 font-mono text-xs text-zinc-400">Lv.99：{monster.attack99}</p>
            ) : null}
          </SpotlightCard>

          <SpotlightCard className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
              <span>速度</span>
              <Zap className="h-4 w-4 text-sky-500" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-zinc-950">
              {monster.speed ?? monster.speed99 ?? "—"}
              {(monster.speed ?? monster.speed99) &&
              !String(monster.speed ?? monster.speed99).includes("km")
                ? " km/h"
                : ""}
            </p>
            {monster.speed && monster.speed99 && monster.speed !== monster.speed99 ? (
              <p className="mt-1 font-mono text-xs text-zinc-400">Lv.99：{monster.speed99}</p>
            ) : null}
          </SpotlightCard>
        </section>
      ) : null}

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
            <CardTitle className="text-base">被動技能 & 聚能被動</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="mb-1.5 text-[11px] font-semibold text-zinc-400">主被動</p>
              {monster.passives.length === 0 ? (
                <p className="text-sm text-zinc-500">無被動技能資料</p>
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {withUniqueKeys(monster.passives).map(({ key, label }) => (
                    <li
                      key={key}
                      className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs text-zinc-800"
                    >
                      {label}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {gaugePassives.length > 0 ? (
              <div className="border-t border-zinc-100 pt-3">
                <p className="mb-1.5 text-[11px] font-semibold text-zinc-400">聚能被動</p>
                <ul className="flex flex-wrap gap-1.5">
                  {withUniqueKeys(gaugePassives).map(({ key, label }) => (
                    <li
                      key={key}
                      className="rounded-md border border-amber-200 bg-amber-50/70 px-2.5 py-1 text-xs font-medium text-amber-900"
                    >
                      {label}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {/* Connect / Shot / Assist Skills */}
      {hasSpecialSkills ? (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4" />
              連攜技能 / 真獸神化專屬技能
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {monster.connectSkill ? (
              <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3.5">
                <p className="text-xs font-bold text-rose-700">連攜技能</p>
                <p className="mt-1 font-medium text-zinc-900">{monster.connectSkill}</p>
                {monster.connectCondition ? (
                  <p className="mt-1.5 text-xs text-zinc-600">
                    發動條件：{monster.connectCondition}
                  </p>
                ) : null}
              </div>
            ) : null}

            {monster.shotSkill ? (
              <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3.5">
                <p className="text-xs font-bold text-indigo-700">彈射技能（Shot Skill）</p>
                <p className="mt-1 text-zinc-800">{monster.shotSkill}</p>
              </div>
            ) : null}

            {monster.assistSkill ? (
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5">
                <p className="text-xs font-bold text-emerald-700">協助技能（Assist Skill）</p>
                <p className="mt-1 text-zinc-800">{monster.assistSkill}</p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {/* Bump Combos */}
      {hasBumps ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-base">
                <span className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-zinc-700" />
                  主友情技
                </span>
                {monster.mainBumpElement ? (
                  <Badge variant="outline" className="gap-1.5 text-xs">
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        ELEMENT_DOT_CLASS[monster.mainBumpElement] ?? "bg-zinc-400",
                      )}
                    />
                    {monster.mainBumpElement}
                  </Badge>
                ) : null}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-base font-bold text-zinc-950">{monster.mainBump ?? "—"}</p>
              {monster.mainBumpPower ? (
                <p className="mt-1 font-mono text-xs text-zinc-500">
                  威力：{monster.mainBumpPower}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-base">
                <span className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-zinc-400" />
                  副友情技
                </span>
                {monster.subBumpElement ? (
                  <Badge variant="outline" className="gap-1.5 text-xs">
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        ELEMENT_DOT_CLASS[monster.subBumpElement] ?? "bg-zinc-400",
                      )}
                    />
                    {monster.subBumpElement}
                  </Badge>
                ) : null}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-base font-bold text-zinc-950">{monster.subBump ?? "無"}</p>
              {monster.subBumpPower ? (
                <p className="mt-1 font-mono text-xs text-zinc-500">威力：{monster.subBumpPower}</p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      ) : null}

      {/* Strike Shot */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle className="text-base">Strike Shot (SS)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm leading-relaxed font-medium text-zinc-800">
            {monster.strikeShot ?? "尚未收錄 SS 技能說明"}
          </p>

          {monster.ssStage1 || monster.ssStage2 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {monster.ssStage1 ? (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5">
                  <p className="text-xs font-bold text-zinc-900">1 階段倍率 / 解說</p>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-zinc-600">
                    {monster.ssStage1}
                  </p>
                </div>
              ) : null}
              {monster.ssStage2 ? (
                <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5">
                  <p className="text-xs font-bold text-zinc-900">2 階段倍率 / 解說</p>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-zinc-600">
                    {monster.ssStage2}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          {monster.ssVoice ? (
            <div className="rounded-xl border border-dashed border-zinc-200 bg-white px-4 py-3 text-xs italic text-zinc-500">
              「{monster.ssVoice}」
            </div>
          ) : null}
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
              <CardContent className="space-y-2 text-xs">
                {monster.upcomingSchedules.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-100 bg-zinc-50 px-3 py-2"
                  >
                    <span className="font-medium text-zinc-900">{s.difficulty || "絕級"}</span>
                    <span className="font-mono text-zinc-600">
                      {formatTaiwanTime(s.startAt)} ~ {formatTaiwanTime(s.endAt)}
                    </span>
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
