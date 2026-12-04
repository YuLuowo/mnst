"use client";

import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ZekkyuQuestEntry } from "@/lib/api";
import { cn, resolveMonsterImage } from "@/lib/utils";
import { ELEMENTS, ZEKKYU_DIFFICULTIES } from "@mnst/core";
import { BookOpen, ExternalLink, Search, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

interface ZekkyuQuestsClientProps {
  zekkyuQuests: Record<string, ZekkyuQuestEntry[]>;
}

function getDifficultyStyle(difficulty: string): string {
  switch (difficulty) {
    case "黎絕":
      return "border-zinc-950 bg-zinc-950 text-white";
    case "轟絕":
      return "border-rose-200 bg-rose-50 text-rose-700";
    case "爆絕":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "超絕":
      return "border-sky-200 bg-sky-50 text-sky-700";
    case "超絕・廻":
      return "border-violet-200 bg-violet-50 text-violet-700";
    default:
      return "border-zinc-200 bg-zinc-50 text-zinc-700";
  }
}

const ELEMENT_DOT_CLASS: Record<string, string> = {
  火: "bg-red-500",
  水: "bg-blue-500",
  木: "bg-emerald-500",
  光: "bg-amber-400",
  闇: "bg-purple-500",
};

export function ZekkyuQuestsClient({ zekkyuQuests }: ZekkyuQuestsClientProps) {
  const [activeTab, setActiveTab] = useState<string>("all");
  const [elementFilter, setElementFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const orderedGroups = useMemo(() => {
    const known = ZEKKYU_DIFFICULTIES.map((diff) => [diff, zekkyuQuests[diff] ?? []] as const);
    const extras = Object.entries(zekkyuQuests).filter(
      ([diff]) => !ZEKKYU_DIFFICULTIES.includes(diff as (typeof ZEKKYU_DIFFICULTIES)[number]),
    );
    return [...known, ...extras].filter(([, items]) => items.length > 0);
  }, [zekkyuQuests]);

  const totalCount = useMemo(
    () => orderedGroups.reduce((sum, [, items]) => sum + items.length, 0),
    [orderedGroups],
  );

  const normalizedQuery = query.trim().toLowerCase();

  const visibleGroups = useMemo(() => {
    return orderedGroups
      .filter(([diff]) => activeTab === "all" || diff === activeTab)
      .map(([diff, items]) => {
        const filtered = items.filter((item) => {
          if (elementFilter !== "all") {
            if (item.monster?.element !== elementFilter) return false;
          }
          if (!normalizedQuery) return true;
          const twName = (item.monster?.name ?? "").toLowerCase();
          const jpName = item.questName.toLowerCase();
          const numStr = item.monsterNumber ? String(item.monsterNumber) : "";
          const sub = (item.subLabel ?? "").toLowerCase();
          return (
            twName.includes(normalizedQuery) ||
            jpName.includes(normalizedQuery) ||
            numStr.includes(normalizedQuery) ||
            sub.includes(normalizedQuery)
          );
        });
        return [diff, filtered] as const;
      })
      .filter(([, items]) => items.length > 0);
  }, [orderedGroups, activeTab, elementFilter, normalizedQuery]);

  const filteredTotal = useMemo(
    () => visibleGroups.reduce((sum, [, items]) => sum + items.length, 0),
    [visibleGroups],
  );

  if (totalCount === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center text-sm text-zinc-500">
        目前尚無絕級關卡資料，請稍後重新整理頁面。
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Difficulty Tabs + Search & Element Filters */}
      <div className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/50 p-4 sm:p-5">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex h-auto flex-wrap justify-start gap-1.5 bg-white p-1.5 ring-1 ring-zinc-200/80">
            <TabsTrigger value="all" className="rounded-lg px-3 py-1.5 text-xs sm:text-sm">
              全部
              <span className="ml-1.5 font-mono text-[11px] opacity-70">{totalCount}</span>
            </TabsTrigger>
            {orderedGroups.map(([diff, items]) => (
              <TabsTrigger
                key={diff}
                value={diff}
                className="rounded-lg px-3 py-1.5 text-xs sm:text-sm"
              >
                {diff}
                <span className="ml-1.5 font-mono text-[11px] opacity-70">{items.length}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋繁中／日文關卡名或圖鑑編號..."
              className="bg-white pr-9 pl-9 text-sm"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="清除搜尋"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* Element Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setElementFilter("all")}
              className={cn(
                "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                elementFilter === "all"
                  ? "border-zinc-950 bg-zinc-950 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950",
              )}
            >
              全屬性
            </button>
            {ELEMENTS.map((elem) => (
              <button
                key={elem}
                type="button"
                onClick={() => setElementFilter((prev) => (prev === elem ? "all" : elem))}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  elementFilter === elem
                    ? "border-zinc-950 bg-zinc-950 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950",
                )}
              >
                <span
                  className={cn("h-2 w-2 rounded-full", ELEMENT_DOT_CLASS[elem] ?? "bg-zinc-400")}
                />
                {elem}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>
            顯示 <strong className="font-mono text-zinc-900">{filteredTotal}</strong> / {totalCount}{" "}
            個絕級關卡
          </span>
          <span>點擊卡片直接開啟對應 GameWith 攻略頁</span>
        </div>
      </div>

      {/* Quest Sections */}
      {visibleGroups.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center text-sm text-zinc-500">
          找不到符合「{query}」的絕級關卡，請試試其他關鍵字或重設屬性篩選。
        </div>
      ) : (
        <div className="space-y-10">
          {visibleGroups.map(([difficulty, items]) => (
            <section key={difficulty}>
              <div className="mb-3.5 flex items-center gap-2.5">
                <h2 className="text-lg font-bold tracking-tight text-zinc-950">{difficulty}</h2>
                <Badge
                  variant="outline"
                  className={cn("text-xs font-semibold", getDifficultyStyle(difficulty))}
                >
                  {items.length} 關
                </Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => {
                  const displayName = item.monster?.name ?? item.questName;
                  const showOriginalJp = item.monster?.name && item.monster.name !== item.questName;
                  const img = resolveMonsterImage(
                    item.monster?.cdnImageUrl ?? null,
                    item.monster?.sourceImageUrl ?? item.sourceImageUrl,
                  );

                  return (
                    <SpotlightCard
                      key={item.id}
                      className="group flex items-center justify-between gap-2 p-3.5 transition-colors hover:border-zinc-400"
                    >
                      <a
                        href={item.guideUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-w-0 flex-1 items-center gap-3.5"
                      >
                        <MonsterAvatar src={img} alt={displayName} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className={cn(
                                "px-1.5 py-0 text-[10px]",
                                item.subLabel === "EX"
                                  ? "border-zinc-950 bg-zinc-950 text-white"
                                  : getDifficultyStyle(difficulty),
                              )}
                            >
                              {item.subLabel ?? difficulty}
                            </Badge>
                            {item.monster?.element ? (
                              <Badge variant="outline" className="gap-1 px-1.5 py-0 text-[10px]">
                                <span
                                  className={cn(
                                    "h-1.5 w-1.5 rounded-full",
                                    ELEMENT_DOT_CLASS[item.monster.element] ?? "bg-zinc-400",
                                  )}
                                />
                                {item.monster.element}
                              </Badge>
                            ) : null}
                            {item.monsterNumber ? (
                              <span className="font-mono text-[11px] text-zinc-400">
                                #{item.monsterNumber}
                              </span>
                            ) : null}
                          </div>

                          <p className="mt-1 flex items-center gap-1 truncate text-sm font-semibold text-zinc-950 group-hover:underline">
                            <span className="truncate">{displayName}</span>
                            <ExternalLink className="h-3 w-3 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-zinc-700" />
                          </p>

                          {showOriginalJp ? (
                            <p className="truncate text-[11px] text-zinc-400">{item.questName}</p>
                          ) : (
                            <p className="text-[11px] text-zinc-400">開啟 GameWith 攻略</p>
                          )}
                        </div>
                      </a>

                      {item.monsterNumber ? (
                        <Link
                          href={`/monsters/${item.monsterNumber}`}
                          title={`查看 ${displayName} 本站圖鑑`}
                          aria-label={`查看 ${displayName} 本站圖鑑`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 transition-colors hover:border-zinc-400 hover:bg-zinc-50 hover:text-zinc-950"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                        </Link>
                      ) : null}
                    </SpotlightCard>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
