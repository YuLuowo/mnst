import { QuickSearchForm } from "@/components/home/quick-search-form";
import { BlurFade } from "@/components/magicui/blur-fade";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { NumberTicker } from "@/components/magicui/number-ticker";
import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchExQuests, fetchMonsterCount, fetchQuestTiers, fetchSchedules } from "@/lib/api";
import { formatTaiwanClock, formatTaiwanDate, resolveMonsterImage } from "@/lib/utils";
import {
  ArrowRight,
  Calculator,
  CalendarClock,
  CheckSquare,
  Flame,
  Gift,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Users,
} from "lucide-react";
import Link from "next/link";

export const revalidate = 60;

export default async function HomePage() {
  const [monsterCount, schedules, exQuests, questTiers] = await Promise.all([
    fetchMonsterCount(),
    fetchSchedules("upcoming", 50).catch(() => []),
    fetchExQuests().catch(() => ({})),
    fetchQuestTiers().catch(() => ({})),
  ]);

  const now = Date.now();
  const activeSchedules = schedules.filter(
    (s) => new Date(s.startAt).getTime() <= now && new Date(s.endAt).getTime() >= now,
  );
  const upcomingSchedules = schedules.filter((s) => new Date(s.startAt).getTime() > now);
  const exCount = Object.values(exQuests).reduce((sum, list) => sum + list.length, 0);
  const tierCount = Object.values(questTiers).reduce((sum, list) => sum + list.length, 0);

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-zinc-200">
        <DotPattern className="[mask-image:radial-gradient(600px_circle_at_center,white,transparent)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <BlurFade delay={0.05}>
            <Badge variant="outline" className="mb-4 bg-white px-2.5 py-1 text-xs text-zinc-600">
              怪物彈珠圖鑑與攻略工具站
            </Badge>
          </BlurFade>

          <BlurFade delay={0.1}>
            <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
              怪物彈珠資料與工具平台
            </h1>
          </BlurFade>

          <BlurFade delay={0.15}>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-zinc-600 sm:text-base">
              整合怪物彈珠圖鑑篩選、台灣時間即時降臨排程、破界星墓與 EX
              關卡資訊，快速查詢攻略所需的一切資料。
            </p>
          </BlurFade>

          <BlurFade delay={0.2} className="mt-7">
            <QuickSearchForm />
          </BlurFade>

          {/* Metrics Row */}
          <BlurFade delay={0.25}>
            <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <div className="rounded-xl border border-zinc-200 bg-white/90 p-4">
                <p className="text-xs text-zinc-500">收錄怪物彈珠圖鑑</p>
                <p className="mt-1 text-2xl font-bold text-zinc-950">
                  <NumberTicker value={monsterCount} />
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white/90 p-4">
                <p className="text-xs text-zinc-500">進行中 / 即將降臨</p>
                <p className="mt-1 text-2xl font-bold text-zinc-950">
                  <NumberTicker value={schedules.length} />
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white/90 p-4">
                <p className="text-xs text-zinc-500">破界星墓關卡</p>
                <p className="mt-1 text-2xl font-bold text-zinc-950">
                  <NumberTicker value={tierCount} />
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white/90 p-4">
                <p className="text-xs text-zinc-500">EX 關卡總覽</p>
                <p className="mt-1 text-2xl font-bold text-zinc-950">
                  <NumberTicker value={exCount} />
                </p>
              </div>
            </div>
          </BlurFade>
        </div>
      </section>

      {/* Live & Upcoming Schedules */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
              絕級降臨即時排程
            </h2>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/schedules" className="block min-w-0">
              查看全部排程
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {activeSchedules.length > 0 && (
          <div className="mt-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-zinc-950" />
              <span className="text-xs font-semibold text-zinc-950">
                現在降臨中（{activeSchedules.length}）
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activeSchedules.map((item) => {
                const img = resolveMonsterImage(
                  item.monster?.cdnImageUrl ?? item.cdnImageUrl,
                  item.monster?.sourceImageUrl ?? item.sourceImageUrl,
                );
                return (
                  <Link
                    key={item.id}
                    href={`/monsters/${item.monsterNumber}`}
                    className="block min-w-0"
                  >
                    <SpotlightCard className="border-zinc-950 p-4">
                      <div className="flex items-center gap-3.5">
                        <MonsterAvatar
                          src={img}
                          alt={item.monster?.name ?? item.questName ?? `#${item.monsterNumber}`}
                          size="md"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <Badge variant="live" className="text-[10px]">
                              LIVE
                            </Badge>
                            {item.difficulty ? (
                              <Badge variant="outline" className="text-[10px]">
                                {item.difficulty}
                              </Badge>
                            ) : null}
                          </div>
                          <p className="mt-1 truncate font-semibold text-zinc-950">
                            {item.monster?.name ?? item.questName ?? `No.${item.monsterNumber}`}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-zinc-500">
                            {formatTaiwanClock(item.startAt)} – {formatTaiwanClock(item.endAt)}
                          </p>
                        </div>
                      </div>
                    </SpotlightCard>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-6">
          <p className="mb-3 text-xs font-semibold text-zinc-500">即將開放</p>
          {upcomingSchedules.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 p-8 text-center text-sm text-zinc-500">
              目前尚無即將開放的排程資料。
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {upcomingSchedules.slice(0, 6).map((item) => {
                const img = resolveMonsterImage(
                  item.monster?.cdnImageUrl ?? item.cdnImageUrl,
                  item.monster?.sourceImageUrl ?? item.sourceImageUrl,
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
                          alt={item.monster?.name ?? item.questName ?? `#${item.monsterNumber}`}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {item.difficulty ? (
                              <Badge variant="secondary" className="text-[10px]">
                                {item.difficulty}
                              </Badge>
                            ) : null}
                            <span className="font-mono text-[11px] text-zinc-400">
                              #{item.monsterNumber}
                            </span>
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-zinc-950">
                            {item.monster?.name ?? item.questName ?? `No.${item.monsterNumber}`}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-zinc-500">
                            {formatTaiwanDate(item.startAt)} {formatTaiwanClock(item.startAt)}–
                            {formatTaiwanClock(item.endAt)}
                          </p>
                        </div>
                      </div>
                    </SpotlightCard>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Feature Shortcuts */}
      <section className="border-t border-zinc-200 bg-zinc-50/50">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Link href="/monsters" className="block min-w-0">
              <SpotlightCard className="h-full p-6">
                <SlidersHorizontal className="h-5 w-5 text-zinc-950" />
                <h3 className="mt-4 font-semibold text-zinc-950">多陷阱交集篩選</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
                  自由組合 11 種主要陷阱、屬性、星等與擊種，按下搜尋即時反查所有適正與替代角色。
                </p>
              </SpotlightCard>
            </Link>

            <Link href="/schedules" className="block min-w-0">
              <SpotlightCard className="h-full p-6">
                <CalendarClock className="h-5 w-5 text-zinc-950" />
                <h3 className="mt-4 font-semibold text-zinc-950">台灣時間降臨行事曆</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
                  自動將日版降臨時間換算為台灣時間（UTC+8），支援依超絕 / 爆絕 / 轟絕 / 黎絕篩選。
                </p>
              </SpotlightCard>
            </Link>

            <Link href="/quests" className="block min-w-0">
              <SpotlightCard className="h-full p-6">
                <Flame className="h-5 w-5 text-zinc-950" />
                <h3 className="mt-4 font-semibold text-zinc-950">破界星墓 & EX 關卡</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
                  收錄最新破界星墓關卡一覽，以及破界星墓、天魔的孤城、禁忌之獄 EX 關卡總覽。
                </p>
              </SpotlightCard>
            </Link>

            <Link href="/checker" className="block min-w-0">
              <SpotlightCard className="h-full p-6">
                <CheckSquare className="h-5 w-5 text-zinc-950" />
                <h3 className="mt-4 font-semibold text-zinc-950">所持 Box & 制霸檢核表</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
                  紀錄破界星墓與 EX 制霸進度、管理個人角色 Box 並支援一鍵匯出進度圖卡 PNG。
                </p>
              </SpotlightCard>
            </Link>

            <Link href="/team-builder" className="block min-w-0">
              <SpotlightCard className="h-full p-6">
                <Users className="h-5 w-5 text-zinc-950" />
                <h3 className="mt-4 font-semibold text-zinc-950">隊伍編成與作業分享</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
                  自由挑選 4 人隊伍並記錄果實與攻略備註，透過分享連結或 PNG 圖卡快速交流作業。
                </p>
              </SpotlightCard>
            </Link>

            <Link href="/tools/ex-counter" className="block min-w-0">
              <SpotlightCard className="h-full p-6">
                <Sparkles className="h-5 w-5 text-zinc-950" />
                <h3 className="mt-4 font-semibold text-zinc-950">EX 周回計數器</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
                  追蹤總場數、連續未出場數、出現率與至寶／結算加倍，自動繪製間隔長條圖並匯出 PNG。
                </p>
              </SpotlightCard>
            </Link>

            <Link href="/zekkyu" className="block min-w-0">
              <SpotlightCard className="h-full p-6">
                <Swords className="h-5 w-5 text-zinc-950" />
                <h3 className="mt-4 font-semibold text-zinc-950">絕級關卡一覽</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
                  彙整黎絕、轟絕、爆絕、超絕與超絕・廻全部關卡，支援依難度、屬性與關鍵字快速篩選。
                </p>
              </SpotlightCard>
            </Link>

            <Link href="/events" className="block min-w-0">
              <SpotlightCard className="h-full p-6">
                <Gift className="h-5 w-5 text-zinc-950" />
                <h3 className="mt-4 font-semibold text-zinc-950">聯動與活動一覽</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
                  收錄歷代聯動合作作品與近期轉蛋、降臨、解禁活動日曆，依年份與分類快速回顧。
                </p>
              </SpotlightCard>
            </Link>

            <Link href="/tools/fruits" className="block min-w-0">
              <SpotlightCard className="h-full p-6">
                <Calculator className="h-5 w-5 text-zinc-950" />
                <h3 className="mt-4 font-semibold text-zinc-950">英雄果實加擊計算機</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-500">
                  自動計算同族、擊種、戰型加擊果實的疊加總量，並主動偵測提醒重複無效的配置。
                </p>
              </SpotlightCard>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
