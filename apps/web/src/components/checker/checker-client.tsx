"use client";

import { ShimmerButton } from "@/components/magicui/shimmer-button";
import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type ExQuestEntry,
  type MonsterItem,
  type QuestTierEntry,
  fetchMonsterByNumber,
  fetchMonsters,
} from "@/lib/api";
import { downloadProgressCardPng } from "@/lib/canvas-export";
import { useOwnedMonsters, useQuestProgress } from "@/lib/local-store";
import { cn, resolveMonsterImage } from "@/lib/utils";
import { Check, Crown, Download, RotateCcw, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

interface CheckerClientProps {
  questTiers: Record<string, QuestTierEntry[]>;
  exQuests: Record<string, ExQuestEntry[]>;
}

export function CheckerClient({ questTiers, exQuests }: CheckerClientProps) {
  const { progress, toggleQuestStatus, resetProgress } = useQuestProgress();
  const { owned, ownedSet, toggleOwned, clearOwned } = useOwnedMonsters();

  const [boxQuery, setBoxQuery] = useState("");
  const [boxSearching, setBoxSearching] = useState(false);
  const [boxSearched, setBoxSearched] = useState(false);
  const [boxError, setBoxError] = useState<string | null>(null);
  const [boxResults, setBoxResults] = useState<MonsterItem[]>([]);
  const [ownedDetails, setOwnedDetails] = useState<Record<number, MonsterItem>>({});
  const fetchedNumbersRef = useRef<Set<number>>(new Set());

  // Load details for owned monsters in batches so they show name + WebP avatar
  useEffect(() => {
    const missing = owned.filter((num) => !fetchedNumbersRef.current.has(num)).slice(0, 60);
    if (missing.length === 0) return;

    for (const num of missing) fetchedNumbersRef.current.add(num);

    let cancelled = false;
    void (async () => {
      const BATCH_SIZE = 10;
      for (let i = 0; i < missing.length; i += BATCH_SIZE) {
        if (cancelled) return;
        const batch = missing.slice(i, i + BATCH_SIZE);
        const entries = await Promise.all(
          batch.map(async (num) => {
            try {
              const detail = await fetchMonsterByNumber(num);
              return detail ? ([num, detail] as const) : null;
            } catch {
              return null;
            }
          }),
        );
        if (cancelled) return;
        const next: Record<number, MonsterItem> = {};
        for (const entry of entries) {
          if (entry) next[entry[0]] = entry[1];
        }
        if (Object.keys(next).length > 0) {
          setOwnedDetails((prev) => ({ ...prev, ...next }));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [owned]);

  const tierList = useMemo(() => Object.entries(questTiers), [questTiers]);
  const exList = useMemo(() => Object.entries(exQuests), [exQuests]);

  const stats = useMemo(() => {
    const allTierItems = tierList.flatMap(([, items]) => items);
    const allExItems = exList.flatMap(([, items]) => items);

    let tierCleared = 0;
    for (const item of allTierItems) {
      const state = progress[`star-tomb:${item.monsterNumber}`];
      if (state?.cleared) tierCleared++;
    }

    let exCleared = 0;
    let exLuckMax = 0;
    for (const item of allExItems) {
      const state = progress[`ex:${item.category}:${item.monsterNumber}`];
      if (state?.cleared) exCleared++;
      if (state?.luckMax) exLuckMax++;
    }

    return {
      tierTotal: allTierItems.length,
      tierCleared,
      exTotal: allExItems.length,
      exCleared,
      exLuckMax,
    };
  }, [tierList, exList, progress]);

  const handleExportPng = () => {
    const sections = [
      {
        label: "破界星墓（總計）",
        cleared: stats.tierCleared,
        total: stats.tierTotal,
      },
      ...exList.map(([category, items]) => {
        let cleared = 0;
        let luckMax = 0;
        for (const item of items) {
          const state = progress[`ex:${category}:${item.monsterNumber}`];
          if (state?.cleared) cleared++;
          if (state?.luckMax) luckMax++;
        }
        return {
          label: `${category} EX`,
          cleared,
          luckMax,
          total: items.length,
        };
      }),
    ];
    downloadProgressCardPng(sections);
  };

  const handleBoxSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = boxQuery.trim();
    if (!trimmed) return;
    setBoxSearching(true);
    setBoxSearched(true);
    setBoxError(null);
    try {
      const data = await fetchMonsters({ q: trimmed, limit: 12 });
      setBoxResults(data.data);
      const cache: Record<number, MonsterItem> = {};
      for (const m of data.data) {
        cache[m.number] = m;
        fetchedNumbersRef.current.add(m.number);
      }
      setOwnedDetails((prev) => ({ ...prev, ...cache }));
    } catch (err) {
      setBoxResults([]);
      setBoxError(err instanceof Error ? err.message : "搜尋角色失敗，請稍後再試");
    } finally {
      setBoxSearching(false);
    }
  };

  const handleConfirmResetProgress = () => {
    if (window.confirm("確定要重設所有破界星墓與 EX 制霸進度嗎？此操作無法復原。")) {
      resetProgress();
    }
  };

  const handleConfirmClearOwned = () => {
    if (window.confirm(`確定要清空我的角色 Box（共 ${owned.length} 隻）嗎？此操作無法復原。`)) {
      clearOwned();
    }
  };

  const tierPct = stats.tierTotal > 0 ? Math.round((stats.tierCleared / stats.tierTotal) * 100) : 0;
  const exPct = stats.exTotal > 0 ? Math.round((stats.exCleared / stats.exTotal) * 100) : 0;

  return (
    <Tabs defaultValue="quests" className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="quests" className="text-xs sm:text-sm">
            破界星墓 & EX 制霸表
          </TabsTrigger>
          <TabsTrigger value="box" className="text-xs sm:text-sm">
            我的角色 Box（{owned.length}）
          </TabsTrigger>
        </TabsList>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportPng}>
            <Download className="h-3.5 w-3.5" />
            匯出進度圖卡 PNG
          </Button>
        </div>
      </div>

      {/* Tab 1: Quest Progress */}
      <TabsContent value="quests" className="space-y-8">
        {/* Progress Summary */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-zinc-950">破界星墓制霸進度</p>
                <span className="font-mono text-sm font-bold text-zinc-950">{tierPct}%</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full bg-zinc-950 transition-all duration-300"
                  style={{ width: `${tierPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                已通關 {stats.tierCleared} / {stats.tierTotal} 關
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-zinc-950">EX 關卡制霸進度</p>
                <span className="font-mono text-sm font-bold text-zinc-950">{exPct}%</span>
              </div>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                <div
                  className="h-full bg-zinc-950 transition-all duration-300"
                  style={{ width: `${exPct}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                已通關 {stats.exCleared} / {stats.exTotal} · 已極運 {stats.exLuckMax} /{" "}
                {stats.exTotal}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Star Tomb Sections */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-950">破界星墓關卡一覽</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleConfirmResetProgress}
              className="text-zinc-500"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重設進度
            </Button>
          </div>

          {tierList.map(([tier, items]) => (
            <div key={tier} className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-zinc-700">{tier}</h3>
                <Badge variant="outline">{items.length} 關</Badge>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => {
                  const key = `star-tomb:${item.monsterNumber}`;
                  const state = progress[key] ?? { cleared: false, luckMax: false };
                  const img = resolveMonsterImage(
                    item.monster.cdnImageUrl,
                    item.monster.sourceImageUrl,
                  );

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "rounded-xl border p-3.5 transition-colors",
                        state.cleared
                          ? "border-zinc-950 bg-zinc-50/70"
                          : "border-zinc-200 bg-white",
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Link href={`/monsters/${item.monsterNumber}`}>
                          <MonsterAvatar
                            src={img}
                            alt={item.monster.name ?? `#${item.monsterNumber}`}
                            size="sm"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/monsters/${item.monsterNumber}`}
                            className="block truncate text-sm font-semibold text-zinc-950 hover:underline"
                          >
                            {item.monster.name ?? `No.${item.monsterNumber}`}
                          </Link>
                          <p className="font-mono text-[11px] text-zinc-400">
                            第 {item.slotOrder} 關 · #{item.monsterNumber}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => toggleQuestStatus(key, "cleared")}
                          className={cn(
                            "inline-flex w-full items-center justify-center gap-1.5 rounded-lg border py-1.5 text-xs font-medium transition-colors cursor-pointer",
                            state.cleared
                              ? "border-zinc-950 bg-zinc-950 text-white"
                              : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400",
                          )}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {state.cleared ? "已通關" : "標記通關"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* EX Quest Sections */}
        <div className="space-y-6 border-t border-zinc-200 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-zinc-950">EX 關卡一覽</h2>
            <Button asChild variant="outline" size="sm">
              <Link href="/tools/ex-counter">前往 EX 周回計數器 →</Link>
            </Button>
          </div>
          {exList.map(([category, items]) => (
            <div key={category} className="space-y-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-zinc-700">{category} EX</h3>
                <Badge variant="outline">{items.length} 隻</Badge>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => {
                  const key = `ex:${category}:${item.monsterNumber}`;
                  const state = progress[key] ?? { cleared: false, luckMax: false };
                  const img = resolveMonsterImage(
                    item.monster.cdnImageUrl,
                    item.monster.sourceImageUrl,
                  );

                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "rounded-xl border p-3.5 transition-colors",
                        state.cleared
                          ? "border-zinc-950 bg-zinc-50/70"
                          : "border-zinc-200 bg-white",
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <Link href={`/monsters/${item.monsterNumber}`}>
                          <MonsterAvatar
                            src={img}
                            alt={item.monster.name ?? `#${item.monsterNumber}`}
                            size="sm"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/monsters/${item.monsterNumber}`}
                            className="block truncate text-sm font-semibold text-zinc-950 hover:underline"
                          >
                            {item.monster.name ?? `No.${item.monsterNumber}`}
                          </Link>
                          <p className="font-mono text-[11px] text-zinc-400">
                            #{item.monsterNumber}
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => toggleQuestStatus(key, "cleared")}
                          className={cn(
                            "inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-xs font-medium transition-colors cursor-pointer",
                            state.cleared
                              ? "border-zinc-950 bg-zinc-950 text-white"
                              : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400",
                          )}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {state.cleared ? "已通關" : "標記通關"}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleQuestStatus(key, "luckMax")}
                          className={cn(
                            "inline-flex items-center justify-center gap-1 rounded-lg border py-1.5 text-xs font-medium transition-colors cursor-pointer",
                            state.luckMax
                              ? "border-zinc-950 bg-zinc-950 text-white"
                              : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400",
                          )}
                        >
                          <Crown className="h-3.5 w-3.5" />
                          {state.luckMax ? "已極運" : "標記極運"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </TabsContent>

      {/* Tab 2: Owned Monster Box */}
      <TabsContent value="box" className="space-y-6">
        <Card>
          <CardContent className="p-5">
            <form onSubmit={handleBoxSearch} className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <Input
                  type="search"
                  value={boxQuery}
                  onChange={(e) => setBoxQuery(e.target.value)}
                  placeholder="搜尋角色名稱或編號以加入 / 移除我的 Box（例如：奧丁、9592）..."
                  className="pl-10"
                />
              </div>
              <ShimmerButton type="submit" disabled={boxSearching}>
                <Search className="h-4 w-4" />
                {boxSearching ? "搜尋中..." : "搜尋角色"}
              </ShimmerButton>
            </form>

            {boxError ? (
              <p className="mt-4 rounded-xl border border-zinc-900 bg-zinc-50 px-4 py-3 text-xs text-zinc-900">
                {boxError}
              </p>
            ) : boxResults.length > 0 ? (
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {boxResults.map((monster) => {
                  const isOwned = ownedSet.has(monster.number);
                  const img = resolveMonsterImage(monster.cdnImageUrl, monster.sourceImageUrl);
                  return (
                    <div
                      key={monster.number}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-xl border p-3",
                        isOwned ? "border-zinc-950 bg-zinc-50" : "border-zinc-200 bg-white",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <MonsterAvatar
                          src={img}
                          alt={monster.name ?? `#${monster.number}`}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-zinc-950">
                            {monster.name ?? `No.${monster.number}`}
                          </p>
                          <p className="font-mono text-[11px] text-zinc-400">#{monster.number}</p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant={isOwned ? "default" : "outline"}
                        onClick={() => toggleOwned(monster.number)}
                      >
                        {isOwned ? "已擁有" : "+ 加入"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            ) : boxSearched && !boxSearching ? (
              <p className="mt-4 text-xs text-zinc-500">
                找不到符合條件的角色，請嘗試其他名稱或圖鑑編號。
              </p>
            ) : null}
          </CardContent>
        </Card>

        {/* Owned List */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-zinc-950">
              已登錄於我的 Box（{owned.length} 隻）
            </h2>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/monsters?searched=1&ownedOnly=1">前往圖鑑篩選我的角色</Link>
              </Button>
              {owned.length > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleConfirmClearOwned}
                  className="text-zinc-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  清空 Box
                </Button>
              ) : null}
            </div>
          </div>

          {owned.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 py-14 text-center text-sm text-zinc-500">
              目前尚未登錄任何角色，可在上方搜尋加入，或於圖鑑篩選頁直接點擊「加入 Box」。
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {owned.map((num) => {
                const detail = ownedDetails[num];
                const img = resolveMonsterImage(detail?.cdnImageUrl, detail?.sourceImageUrl);
                return (
                  <div
                    key={num}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-3"
                  >
                    <Link
                      href={`/monsters/${num}`}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      <MonsterAvatar src={img} alt={detail?.name ?? `#${num}`} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-zinc-950 hover:underline">
                          {detail?.name ?? `No.${num}`}
                        </p>
                        <p className="font-mono text-[11px] text-zinc-400">
                          #{num}
                          {detail?.element ? ` · ${detail.element}` : ""}
                        </p>
                      </div>
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleOwned(num)}
                      className="text-zinc-400 hover:text-zinc-950"
                    >
                      移除
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </TabsContent>
    </Tabs>
  );
}
