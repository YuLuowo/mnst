import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SITE_URL, fetchExQuests, fetchQuestTiers } from "@/lib/api";
import { buildPageOg } from "@/lib/seo";
import { resolveMonsterImage } from "@/lib/utils";
import type { Metadata } from "next";
import Link from "next/link";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "破界星墓 & EX 關卡總覽",
  description:
    "整理怪物彈珠最新破界星墓攻略階層（組別A、組別B、新階層）以及破界星墓、天魔的孤城、禁忌之獄、超絕/爆絕 EX 關卡清單。",
  alternates: { canonical: `${SITE_URL}/quests` },
  ...buildPageOg({
    path: "/quests",
    title: "破界星墓 & EX 關卡總覽",
    subtitle: "收錄最新 15 關破界星墓（組別A / 組別B / 新階層）與完整 EX 登場角色清單。",
    tag: "高難度總覽",
  }),
};

export default async function QuestsPage() {
  const [questTiers, exQuests] = await Promise.all([fetchQuestTiers(), fetchExQuests()]);
  const tierEntries = Object.entries(questTiers);
  const exEntries = Object.entries(exQuests);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 border-b border-zinc-200 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          破界星墓 & EX 關卡總覽
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          彙整高難度系列關卡與 EX 登場角色，點擊卡片可查看該角色完整圖鑑資料與對應陷阱。
        </p>
      </div>

      <Tabs defaultValue="star-tomb">
        <TabsList>
          <TabsTrigger value="star-tomb">破界星墓關卡一覽</TabsTrigger>
          <TabsTrigger value="ex">EX 關卡一覽</TabsTrigger>
        </TabsList>

        <TabsContent value="star-tomb" className="space-y-8 pt-2">
          {tierEntries.map(([tier, items]) => (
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
                    <Link key={item.id} href={`/monsters/${item.monsterNumber}`}>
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
                            <p className="font-mono text-xs text-zinc-400">#{item.monsterNumber}</p>
                          </div>
                        </div>
                      </SpotlightCard>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </TabsContent>

        <TabsContent value="ex" className="space-y-8 pt-2">
          {exEntries.map(([category, items]) => (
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
                    <Link key={item.id} href={`/monsters/${item.monsterNumber}`}>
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
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
