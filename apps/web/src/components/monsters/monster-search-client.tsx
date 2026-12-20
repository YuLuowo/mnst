"use client";

import { ShimmerButton } from "@/components/magicui/shimmer-button";
import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type MonsterSearchParams,
  type PaginatedMonsters,
  buildMonsterQueryString,
  fetchMonsters,
} from "@/lib/api";
import { useOwnedMonsters } from "@/lib/local-store";
import { cn, resolveMonsterImage } from "@/lib/utils";
import { ABILITIES, ELEMENTS } from "@mnst/core";
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

const STARS = ["6", "5", "4", "3", "2", "1"] as const;
const BATTLE_TYPES = ["反射", "貫通"] as const;
const EVOLUTIONS = [
  "真獸神化",
  "獸神化·改",
  "獸神化",
  "神化",
  "進化",
  "進化前",
  "獸神化前",
  "真獸神化前",
] as const;

export function MonsterSearchClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [q, setQ] = useState(() => searchParams.get("q") ?? "");
  const [element, setElement] = useState(() => searchParams.get("element") ?? "");
  const [star, setStar] = useState(() => searchParams.get("star") ?? "");
  const [battleType, setBattleType] = useState(() => searchParams.get("battleType") ?? "");
  const [evolution, setEvolution] = useState(() => searchParams.get("evolution") ?? "");
  const [selectedAbilities, setSelectedAbilities] = useState<string[]>(() => {
    const raw = searchParams.get("abilities");
    return raw ? raw.split(",").filter(Boolean) : [];
  });
  const [ownedOnly, setOwnedOnly] = useState(() => searchParams.get("ownedOnly") === "1");
  const { owned, ownedSet, toggleOwned } = useOwnedMonsters();

  const [hasSearched, setHasSearched] = useState(() => searchParams.get("searched") === "1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PaginatedMonsters | null>(null);
  const requestIdRef = useRef(0);

  const runSearch = useCallback(async (params: MonsterSearchParams) => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    setHasSearched(true);
    try {
      const data = await fetchMonsters({ ...params, limit: 24 });
      if (reqId !== requestIdRef.current) return;
      setResult(data);
    } catch (err) {
      if (reqId !== requestIdRef.current) return;
      setError(err instanceof Error ? err.message : "查詢發生錯誤，請稍後再試");
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  // 同步網址參數與表單狀態；只有在網址帶入 searched=1 時才自動執行查詢
  useEffect(() => {
    const nextQ = searchParams.get("q") ?? "";
    const nextElement = searchParams.get("element") ?? "";
    const nextStar = searchParams.get("star") ?? "";
    const nextBattleType = searchParams.get("battleType") ?? "";
    const nextEvolution = searchParams.get("evolution") ?? "";
    const rawAbilities = searchParams.get("abilities");
    const nextAbilities = rawAbilities ? rawAbilities.split(",").filter(Boolean) : [];
    const nextOwnedOnly = searchParams.get("ownedOnly") === "1";

    setQ(nextQ);
    setElement(nextElement);
    setStar(nextStar);
    setBattleType(nextBattleType);
    setEvolution(nextEvolution);
    setSelectedAbilities(nextAbilities);
    setOwnedOnly(nextOwnedOnly);

    if (searchParams.get("searched") !== "1") {
      requestIdRef.current += 1;
      setHasSearched(false);
      setLoading(false);
      setResult(null);
      setError(null);
      return;
    }

    const pageNum = Number.parseInt(searchParams.get("page") ?? "1", 10);
    const params: MonsterSearchParams = {
      q: nextQ || undefined,
      element: nextElement || undefined,
      star: nextStar || undefined,
      battleType: nextBattleType || undefined,
      evolution: nextEvolution || undefined,
      abilities: nextAbilities.length > 0 ? nextAbilities : undefined,
      page: Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1,
    };
    void runSearch(params);
  }, [searchParams, runSearch]);

  const toggleAbility = (ability: string) => {
    setSelectedAbilities((prev) =>
      prev.includes(ability) ? prev.filter((item) => item !== ability) : [...prev, ability],
    );
  };

  const commitSearch = (page = 1) => {
    const params: MonsterSearchParams = {
      q: q.trim() || undefined,
      element: element || undefined,
      star: star || undefined,
      battleType: battleType || undefined,
      evolution: evolution || undefined,
      abilities: selectedAbilities.length > 0 ? selectedAbilities : undefined,
      page,
    };
    const qs = buildMonsterQueryString(params);
    const ownedParam = ownedOnly ? "&ownedOnly=1" : "";
    router.push(`/monsters?searched=1${qs ? `&${qs}` : ""}${ownedParam}`, { scroll: false });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    commitSearch(1);
  };

  const handleReset = () => {
    requestIdRef.current += 1;
    setQ("");
    setElement("");
    setStar("");
    setBattleType("");
    setEvolution("");
    setSelectedAbilities([]);
    setOwnedOnly(false);
    setHasSearched(false);
    setLoading(false);
    setResult(null);
    setError(null);
    router.push("/monsters", { scroll: false });
  };

  const activeFilterCount =
    (q.trim() ? 1 : 0) +
    (element ? 1 : 0) +
    (star ? 1 : 0) +
    (battleType ? 1 : 0) +
    (evolution ? 1 : 0) +
    selectedAbilities.length;

  return (
    <div className="space-y-8">
      {/* Filter Panel */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Keyword input */}
            <div className="space-y-2">
              <label htmlFor="monster-keyword" className="text-xs font-semibold text-zinc-700">
                關鍵字 / 圖鑑編號
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <Input
                  id="monster-keyword"
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="輸入角色名稱或圖鑑編號（例如：多佛歐茲、9592）..."
                  className="pl-10"
                />
              </div>
            </div>

            {/* Row 1: Element, Star, BattleType */}
            <div className="grid gap-5 md:grid-cols-3">
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-zinc-700">屬性</span>
                <div className="flex flex-wrap gap-1.5">
                  {ELEMENTS.map((el) => (
                    <button
                      key={el}
                      type="button"
                      onClick={() => setElement((prev) => (prev === el ? "" : el))}
                      aria-pressed={element === el}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        element === el
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400",
                      )}
                    >
                      {el}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-zinc-700">星等</span>
                <div className="flex flex-wrap gap-1.5">
                  {STARS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStar((prev) => (prev === s ? "" : s))}
                      aria-pressed={star === s}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        star === s
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400",
                      )}
                    >
                      ★{s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-zinc-700">擊種</span>
                <div className="flex flex-wrap gap-1.5">
                  {BATTLE_TYPES.map((bt) => (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => setBattleType((prev) => (prev === bt ? "" : bt))}
                      aria-pressed={battleType === bt}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        battleType === bt
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400",
                      )}
                    >
                      {bt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Evolution */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-zinc-700">進化型態</span>
              <div className="flex flex-wrap gap-1.5">
                {EVOLUTIONS.map((ev) => (
                  <button
                    key={ev}
                    type="button"
                    onClick={() => setEvolution((prev) => (prev === ev ? "" : ev))}
                    aria-pressed={evolution === ev}
                    className={cn(
                      "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      evolution === ev
                        ? "border-zinc-950 bg-zinc-950 text-white"
                        : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400",
                    )}
                  >
                    {ev}
                  </button>
                ))}
              </div>
            </div>

            {/* Multi-Ability AND filter */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-700">
                  對應陷阱（多選交集 AND）
                </span>
                {selectedAbilities.length > 0 ? (
                  <span className="text-xs text-zinc-500">已選 {selectedAbilities.length} 項</span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ABILITIES.map((ability) => {
                  const selected = selectedAbilities.includes(ability);
                  return (
                    <button
                      key={ability}
                      type="button"
                      onClick={() => toggleAbility(ability)}
                      aria-pressed={selected}
                      className={cn(
                        "rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        selected
                          ? "border-zinc-950 bg-zinc-950 text-white"
                          : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400",
                      )}
                    >
                      {ability}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setOwnedOnly((prev) => !prev)}
                  aria-pressed={ownedOnly}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    ownedOnly
                      ? "border-zinc-950 bg-zinc-950 text-white"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400",
                  )}
                >
                  {ownedOnly ? (
                    <BookmarkCheck className="h-3.5 w-3.5" />
                  ) : (
                    <Bookmark className="h-3.5 w-3.5" />
                  )}
                  只顯示我擁有的角色（{owned.length}）
                </button>
                <p className="text-xs text-zinc-500">
                  {activeFilterCount > 0
                    ? `已設定 ${activeFilterCount} 項篩選條件`
                    : "可自由組合條件後點擊搜尋"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" onClick={handleReset}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  重設條件
                </Button>
                <ShimmerButton type="submit" disabled={loading}>
                  <Search className="h-4 w-4" />
                  {loading ? "搜尋中..." : "開始搜尋"}
                </ShimmerButton>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Guard State: Before First Search */}
      {!hasSearched && !loading ? (
        <div
          data-testid="search-idle-state"
          className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 px-6 py-16 text-center"
        >
          <SlidersHorizontal className="mx-auto h-7 w-7 text-zinc-400" />
          <h2 className="mt-3 text-base font-semibold text-zinc-900">開始探索怪物彈珠圖鑑</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500">
            請於上方輸入名稱、編號，或勾選屬性、擊種與對應陷阱，點擊「開始搜尋」即可查看結果。
          </p>
        </div>
      ) : null}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton
            <div key={idx} className="rounded-xl border border-zinc-200 p-4">
              <div className="flex items-center gap-3.5">
                <Skeleton className="h-16 w-16 shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-3 w-4/5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Error State */}
      {error ? (
        <div className="rounded-xl border border-zinc-900 bg-zinc-50 p-6 text-center text-sm text-zinc-900">
          {error}
        </div>
      ) : null}

      {/* Results */}
      {hasSearched && !loading && result
        ? (() => {
            const visibleItems = ownedOnly
              ? result.data.filter((m) => ownedSet.has(m.number))
              : result.data;
            return (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <p className="text-sm text-zinc-600">
                    共找到{" "}
                    <span className="font-semibold text-zinc-950">
                      {ownedOnly ? visibleItems.length : result.pagination.total}
                    </span>{" "}
                    筆符合條件的怪物
                    {ownedOnly ? "（僅顯示本頁已擁有角色）" : ""}
                    {!ownedOnly && result.pagination.totalPages > 1
                      ? `（第 ${result.pagination.page} / ${result.pagination.totalPages} 頁）`
                      : ""}
                  </p>
                </div>

                {visibleItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-200 py-14 text-center text-sm text-zinc-500">
                    {ownedOnly
                      ? "本頁結果中沒有你已登錄於 Box 的角色，可取消勾選「只顯示我擁有的角色」或先至檢核表加入角色。"
                      : "找不到符合條件的怪物，建議減少部分陷阱或篩選條件後再試。"}
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {visibleItems.map((monster) => {
                      const img = resolveMonsterImage(monster.cdnImageUrl, monster.sourceImageUrl);
                      const isOwned = ownedSet.has(monster.number);
                      return (
                        <SpotlightCard key={monster.number} className="h-full p-4">
                          <div className="flex items-start gap-3.5">
                            <Link href={`/monsters/${monster.number}`}>
                              <MonsterAvatar
                                src={img}
                                alt={monster.name ?? `No.${monster.number}`}
                                size="md"
                              />
                            </Link>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono text-[11px] text-zinc-400">
                                    #{monster.number}
                                  </span>
                                  {monster.element ? (
                                    <Badge variant="outline" className="text-[10px]">
                                      {monster.element}
                                    </Badge>
                                  ) : null}
                                  {monster.battleType ? (
                                    <Badge variant="secondary" className="text-[10px]">
                                      {monster.battleType}
                                    </Badge>
                                  ) : null}
                                  {monster.star ? (
                                    <span className="text-[11px] text-zinc-500">
                                      ★{monster.star}
                                    </span>
                                  ) : null}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => toggleOwned(monster.number)}
                                  title={isOwned ? "從 Box 移除" : "加入我的 Box"}
                                  aria-label={isOwned ? "從 Box 移除" : "加入我的 Box"}
                                  className={cn(
                                    "rounded-md p-1 transition-colors cursor-pointer",
                                    isOwned
                                      ? "bg-zinc-950 text-white"
                                      : "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-950",
                                  )}
                                >
                                  {isOwned ? (
                                    <BookmarkCheck className="h-3.5 w-3.5" />
                                  ) : (
                                    <Bookmark className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </div>

                              <Link
                                href={`/monsters/${monster.number}`}
                                className="mt-1 block truncate font-semibold text-zinc-950 hover:underline"
                              >
                                {monster.name ?? `No.${monster.number}`}
                              </Link>

                              {monster.evolution ? (
                                <p className="text-xs text-zinc-500">{monster.evolution}</p>
                              ) : null}

                              {monster.abilities.length > 0 ? (
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {monster.abilities.slice(0, 4).map((ab) => (
                                    <span
                                      key={ab}
                                      className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-[10px] text-zinc-700"
                                    >
                                      {ab}
                                    </span>
                                  ))}
                                  {monster.abilities.length > 4 ? (
                                    <span className="text-[10px] text-zinc-400">
                                      +{monster.abilities.length - 4}
                                    </span>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>
                          </div>
                        </SpotlightCard>
                      );
                    })}
                  </div>
                )}

                {/* Pagination */}
                {result.pagination.totalPages > 1 ? (
                  <div className="flex items-center justify-center gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={result.pagination.page <= 1}
                      onClick={() => commitSearch(result.pagination.page - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      上一頁
                    </Button>
                    <span className="px-3 font-mono text-xs text-zinc-600">
                      {result.pagination.page} / {result.pagination.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={result.pagination.page >= result.pagination.totalPages}
                      onClick={() => commitSearch(result.pagination.page + 1)}
                    >
                      下一頁
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                ) : null}
              </div>
            );
          })()
        : null}
    </div>
  );
}
