import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SITE_URL, fetchEndgameQuests, fetchExQuests, fetchQuestTiers } from "@/lib/api";
import { buildPageOg } from "@/lib/seo";
import { resolveMonsterImage } from "@/lib/utils";
import { ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "怪物彈珠高難度關卡總覽｜破界星墓・天魔的孤城・禁忌之獄・未開・EX",
  description:
    "整理《怪物彈珠》最新破界星墓（組別A/B/新階層）、天魔的孤城（試煉之間/空中庭園）、禁忌之獄、未開的幻洞、未開的砂宮、霸者之塔與 EX 關卡總覽。",
  alternates: { canonical: `${SITE_URL}/quests` },
  ...buildPageOg({
    path: "/quests",
    title: "怪物彈珠高難度關卡總覽",
    subtitle: "收錄破界星墓、天魔的孤城、禁忌之獄、未開的幻洞／砂宮、霸者之塔與 EX 關卡清單。",
    tag: "高難度總覽",
  }),
};

export default async function QuestsPage() {
  const [questTiers, exQuests, endgameQuests] = await Promise.all([
    fetchQuestTiers().catch(() => ({})),
    fetchExQuests().catch(() => ({})),
    fetchEndgameQuests(),
  ]);
  const tierEntries = Object.entries(questTiers);
  const exEntries = Object.entries(exQuests);
  const endgameEntries = Object.entries(endgameQuests).filter(
    ([, groups]) => Object.values(groups).flat().length > 0,
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 border-b border-zinc-200 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          怪物彈珠高難度關卡總覽
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          彙整破界星墓、EX
          關卡以及天魔的孤城、禁忌之獄、未開的幻洞／砂宮、霸者之塔等常駐高難度系列。
        </p>
      </div>

      <Tabs defaultValue="star-tomb">
        <TabsList className="mb-4 flex h-auto flex-wrap justify-start gap-1.5 bg-zinc-100/90 p-1.5">
          <TabsTrigger value="star-tomb" className="rounded-lg px-3 py-1.5 text-xs sm:text-sm">
            破界星墓
          </TabsTrigger>
          <TabsTrigger value="ex" className="rounded-lg px-3 py-1.5 text-xs sm:text-sm">
            EX 關卡
          </TabsTrigger>
          {endgameEntries.map(([series, groups]) => {
            const count = Object.values(groups).flat().length;
            return (
              <TabsTrigger
                key={series}
                value={series}
                className="rounded-lg px-3 py-1.5 text-xs sm:text-sm"
              >
                {series}
                <span className="ml-1 font-mono text-[10px] opacity-70">{count}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value="star-tomb" className="space-y-8 pt-2">
          {tierEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center text-sm text-zinc-500">
              目前尚無破界星墓關卡資料，請稍後重新整理。
            </div>
          ) : (
            tierEntries.map(([tier, items]) => (
              <section key={tier}>
                <div className="mb-3 flex items-center gap-2">
                  <h2 className="text-lg font-bold text-zinc-950">{tier}</h2>
                  <Badge variant="outline">{items.length} 關</Badge>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => {
                    const img = resolveMonsterImage(
                      item.monster.cdnImageUrl,
                      item.monster.sourceImageUrl,
                    );
                    return (
                      <Link
                        key={item.id}
                        href={`/monsters/${item.monsterNumber}`}
                        className="block min-w-0"
                      >
                        <SpotlightCard className="p-4">
                          <div className="flex items-center gap-3.5">
                            <MonsterAvatar
                              src={img}
                              alt={item.monster.name ?? `No.${item.monsterNumber}`}
                              size="md"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <Badge variant="secondary" className="text-[10px]">
                                  第 {item.slotOrder} 關
                                </Badge>
                                {item.monster.element ? (
                                  <Badge variant="outline" className="text-[10px]">
                                    {item.monster.element}
                                  </Badge>
                                ) : null}
                              </div>
                              <p className="mt-1 truncate font-semibold text-zinc-950">
                                {item.monster.name ?? `No.${item.monsterNumber}`}
                              </p>
                              <p className="font-mono text-xs text-zinc-400">
                                #{item.monsterNumber}
                              </p>
                            </div>
                          </div>
                        </SpotlightCard>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </TabsContent>

        <TabsContent value="ex" className="space-y-8 pt-2">
          {exEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center text-sm text-zinc-500">
              目前尚無 EX 關卡資料，請稍後重新整理。
            </div>
          ) : (
            exEntries.map(([category, items]) => (
              <section key={category}>
                <div className="mb-3 flex items-center gap-2">
                  <h2 className="text-lg font-bold text-zinc-950">{category} EX</h2>
                  <Badge variant="outline">{items.length} 隻</Badge>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => {
                    const img = resolveMonsterImage(
                      item.monster.cdnImageUrl,
                      item.monster.sourceImageUrl,
                    );
                    return (
                      <Link
                        key={item.id}
                        href={`/monsters/${item.monsterNumber}`}
                        className="block min-w-0"
                      >
                        <SpotlightCard className="p-4">
                          <div className="flex items-center gap-3.5">
                            <MonsterAvatar
                              src={img}
                              alt={item.monster.name ?? `No.${item.monsterNumber}`}
                              size="md"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                {item.monster.element ? (
                                  <Badge variant="outline" className="text-[10px]">
                                    {item.monster.element}
                                  </Badge>
                                ) : null}
                                <span className="font-mono text-[11px] text-zinc-400">
                                  #{item.monsterNumber}
                                </span>
                              </div>
                              <p className="mt-1 truncate font-semibold text-zinc-950">
                                {item.monster.name ?? `No.${item.monsterNumber}`}
                              </p>
                            </div>
                          </div>
                        </SpotlightCard>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </TabsContent>

        {endgameEntries.map(([series, groups]) => (
          <TabsContent key={series} value={series} className="space-y-8 pt-2">
            {Object.entries(groups).map(([subGroup, items]) => (
              <section key={subGroup}>
                <div className="mb-3 flex items-center gap-2">
                  <h2 className="text-lg font-bold text-zinc-950">{subGroup}</h2>
                  <Badge variant="outline">{items.length} 關</Badge>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {items.map((item) => {
                    const img = resolveMonsterImage(
                      item.monster?.cdnImageUrl ?? null,
                      item.monster?.sourceImageUrl ?? item.sourceImageUrl,
                    );
                    const bossName = item.monster?.name ?? null;
                    return (
                      <a
                        key={item.id}
                        href={item.guideUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="group block min-w-0"
                      >
                        <SpotlightCard className="p-3.5 transition-colors group-hover:border-zinc-400">
                          <div className="flex items-center gap-3">
                            {img ? (
                              <MonsterAvatar src={img} alt={item.stageName} size="sm" />
                            ) : (
                              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-100 font-mono text-xs font-bold text-zinc-700">
                                {item.sortOrder}
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="flex items-center gap-1 text-sm font-semibold text-zinc-950 group-hover:underline">
                                <span className="truncate">{item.stageName}</span>
                                <ExternalLink className="h-3 w-3 shrink-0 text-zinc-400" />
                              </p>
                              {bossName ? (
                                <p className="truncate text-[11px] text-zinc-400">{bossName}</p>
                              ) : null}
                            </div>
                          </div>
                        </SpotlightCard>
                      </a>
                    );
                  })}
                </div>
              </section>
            ))}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
