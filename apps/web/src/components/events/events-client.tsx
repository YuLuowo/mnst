"use client";

import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { GameEventItem } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Calendar, ExternalLink, Search, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";

interface EventsClientProps {
  calendarEvents: GameEventItem[];
  collabs: GameEventItem[];
}

function getCategoryStyle(category: string): string {
  switch (category) {
    case "聯動":
      return "border-indigo-200 bg-indigo-50 text-indigo-700";
    case "限定":
      return "border-rose-200 bg-rose-50 text-rose-700";
    case "活動":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";
    case "降臨":
      return "border-amber-200 bg-amber-50 text-amber-800";
    case "解禁":
      return "border-orange-200 bg-orange-50 text-orange-800";
    case "守護獸":
      return "border-purple-200 bg-purple-50 text-purple-700";
    case "維護":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-zinc-200 bg-zinc-50 text-zinc-700";
  }
}

export function EventsClient({ calendarEvents, collabs }: EventsClientProps) {
  const [catFilter, setCatFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [collabQuery, setCollabQuery] = useState("");
  const [failedBanners, setFailedBanners] = useState<Record<number, boolean>>({});

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const ev of calendarEvents) set.add(ev.category);
    return [...set];
  }, [calendarEvents]);

  const filteredCalendar = useMemo(() => {
    return calendarEvents.filter((ev) => catFilter === "all" || ev.category === catFilter);
  }, [calendarEvents, catFilter]);

  const collabYears = useMemo(() => {
    const set = new Set<number>();
    for (const c of collabs) {
      if (c.year) set.add(c.year);
    }
    return [...set].sort((a, b) => b - a);
  }, [collabs]);

  const filteredCollabs = useMemo(() => {
    const q = collabQuery.trim().toLowerCase();
    return collabs.filter((c) => {
      if (yearFilter !== "all" && String(c.year ?? "") !== yearFilter) return false;
      if (!q) return true;
      return c.title.toLowerCase().includes(q) || (c.periodLabel ?? "").toLowerCase().includes(q);
    });
  }, [collabs, yearFilter, collabQuery]);

  return (
    <Tabs defaultValue="collabs" className="w-full">
      <TabsList className="mb-6 flex h-auto flex-wrap justify-start gap-1.5 bg-zinc-100/90 p-1.5">
        <TabsTrigger value="collabs" className="gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm">
          <Sparkles className="h-3.5 w-3.5" />
          歷代聯動一覽
          <span className="ml-1 font-mono text-[11px] opacity-70">{collabs.length}</span>
        </TabsTrigger>
        <TabsTrigger value="calendar" className="gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-sm">
          <Calendar className="h-3.5 w-3.5" />
          近期活動日曆
          <span className="ml-1 font-mono text-[11px] opacity-70">{calendarEvents.length}</span>
        </TabsTrigger>
      </TabsList>

      {/* Collabs Tab */}
      <TabsContent value="collabs" className="space-y-6">
        <div className="space-y-3 rounded-2xl border border-zinc-200 bg-zinc-50/50 p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                value={collabQuery}
                onChange={(e) => setCollabQuery(e.target.value)}
                placeholder="搜尋聯動作品名稱或年份..."
                className="bg-white pr-9 pl-9 text-sm"
              />
              {collabQuery ? (
                <button
                  type="button"
                  onClick={() => setCollabQuery("")}
                  aria-label="清除搜尋"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            <div className="text-xs text-zinc-500">
              顯示 <strong className="font-mono text-zinc-900">{filteredCollabs.length}</strong> /{" "}
              {collabs.length} 檔聯動
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setYearFilter("all")}
              aria-pressed={yearFilter === "all"}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                yearFilter === "all"
                  ? "border-zinc-950 bg-zinc-950 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950",
              )}
            >
              全部年份
            </button>
            {collabYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setYearFilter((prev) => (prev === String(yr) ? "all" : String(yr)))}
                aria-pressed={yearFilter === String(yr)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 font-mono text-xs font-medium transition-colors cursor-pointer",
                  yearFilter === String(yr)
                    ? "border-zinc-950 bg-zinc-950 text-white"
                    : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950",
                )}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        {filteredCollabs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center text-sm text-zinc-500">
            找不到符合條件的聯動活動。
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCollabs.map((c) => {
              const cardInner = (
                <SpotlightCard
                  key={c.id}
                  className="group flex h-full flex-col overflow-hidden transition-colors hover:border-zinc-400"
                >
                  {c.bannerUrl && !failedBanners[c.id] ? (
                    <div className="aspect-[2/1] w-full overflow-hidden border-b border-zinc-100 bg-zinc-100">
                      <img
                        src={c.bannerUrl}
                        alt={c.title}
                        loading="lazy"
                        onError={() =>
                          setFailedBanners((prev) => ({
                            ...prev,
                            [c.id]: true,
                          }))
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                  ) : (
                    <div className="flex aspect-[2/1] w-full items-center justify-center border-b border-zinc-100 bg-zinc-50 text-xs font-medium text-zinc-400">
                      {c.periodLabel ?? "聯動活動"}
                    </div>
                  )}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant="outline"
                          className={cn("px-1.5 py-0 text-[10px]", getCategoryStyle("聯動"))}
                        >
                          聯動
                        </Badge>
                        {c.periodLabel ? (
                          <span className="font-mono text-[11px] text-zinc-400">
                            {c.periodLabel}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2 flex items-start gap-1 text-sm font-bold leading-snug text-zinc-950 group-hover:underline">
                        <span className="flex-1">{c.title}</span>
                        {c.linkUrl ? (
                          <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        ) : null}
                      </p>
                    </div>
                  </div>
                </SpotlightCard>
              );

              return c.linkUrl ? (
                <a
                  key={c.id}
                  href={c.linkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block h-full min-w-0"
                >
                  {cardInner}
                </a>
              ) : (
                <div key={c.id} className="h-full min-w-0">
                  {cardInner}
                </div>
              );
            })}
          </div>
        )}
      </TabsContent>

      {/* Calendar Events Tab */}
      <TabsContent value="calendar" className="space-y-5">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCatFilter("all")}
            aria-pressed={catFilter === "all"}
            className={cn(
              "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
              catFilter === "all"
                ? "border-zinc-950 bg-zinc-950 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950",
            )}
          >
            全部分類 ({calendarEvents.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter((prev) => (prev === cat ? "all" : cat))}
              aria-pressed={catFilter === cat}
              className={cn(
                "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                catFilter === cat
                  ? "border-zinc-950 bg-zinc-950 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950",
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        {filteredCalendar.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 p-12 text-center text-sm text-zinc-500">
            目前尚無此分類的活動紀錄。
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredCalendar.map((ev) => {
              const content = (
                <SpotlightCard
                  key={ev.id}
                  className="group h-full p-4 transition-colors hover:border-zinc-400"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Badge
                      variant="outline"
                      className={cn("px-1.5 py-0 text-[10px]", getCategoryStyle(ev.category))}
                    >
                      {ev.category}
                    </Badge>
                    {ev.periodLabel ? (
                      <span className="font-mono text-[11px] text-zinc-500">{ev.periodLabel}</span>
                    ) : null}
                  </div>
                  <h3 className="mt-2 flex items-center gap-1.5 text-sm font-bold text-zinc-950 group-hover:underline">
                    <span>{ev.title}</span>
                    {ev.linkUrl ? (
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    ) : null}
                  </h3>
                  {ev.description ? (
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">{ev.description}</p>
                  ) : null}
                </SpotlightCard>
              );

              return ev.linkUrl ? (
                <a
                  key={ev.id}
                  href={ev.linkUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="block h-full min-w-0"
                >
                  {content}
                </a>
              ) : (
                <div key={ev.id} className="h-full min-w-0">
                  {content}
                </div>
              );
            })}
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}
