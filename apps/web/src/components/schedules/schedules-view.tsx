"use client";

import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ScheduleItem } from "@/lib/api";
import { formatTaiwanClock, formatTaiwanDate, resolveMonsterImage } from "@/lib/utils";
import { CalendarPlus, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

interface SchedulesViewProps {
  schedules: ScheduleItem[];
  initialNow?: number;
}

const DIFFICULTY_ORDER = [
  "黎絕",
  "黎絶",
  "轟絕",
  "轟絶",
  "爆絕",
  "爆絶",
  "超絕",
  "超絶",
  "超絕・廻",
  "超絶・廻",
];

function buildGoogleCalendarUrl(item: ScheduleItem): string {
  const fmt = (iso: string) =>
    new Date(iso)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
  const title = `[怪物彈珠] ${item.difficulty ? `${item.difficulty} ` : ""}${item.monster?.name ?? item.questName ?? `No.${item.monsterNumber}`}`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${fmt(item.startAt)}/${fmt(item.endAt)}`,
    details: item.questUrl
      ? `攻略連結：${item.questUrl}\nmnst 圖鑑：https://mnst.yuluowo.com/monsters/${item.monsterNumber}`
      : `mnst 圖鑑：https://mnst.yuluowo.com/monsters/${item.monsterNumber}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function SchedulesView({ schedules, initialNow }: SchedulesViewProps) {
  const [tab, setTab] = useState<"upcoming" | "active" | "all">("upcoming");
  const [difficulty, setDifficulty] = useState<string>("ALL");
  const [now, setNow] = useState<number>(() => initialNow ?? Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(Date.now());
    }, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const difficulties = useMemo(() => {
    const set = new Set<string>();
    for (const s of schedules) {
      if (s.difficulty) set.add(s.difficulty);
    }
    return [...set].sort((a, b) => {
      const ia = DIFFICULTY_ORDER.indexOf(a);
      const ib = DIFFICULTY_ORDER.indexOf(b);
      if (ia === -1 && ib === -1) return a.localeCompare(b, "zh-TW");
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
  }, [schedules]);

  const filtered = useMemo(() => {
    return schedules.filter((item) => {
      const start = new Date(item.startAt).getTime();
      const end = new Date(item.endAt).getTime();
      if (tab === "active" && !(start <= now && end >= now)) return false;
      if (tab === "upcoming" && end < now) return false;
      if (difficulty !== "ALL" && item.difficulty !== difficulty) return false;
      return true;
    });
  }, [schedules, tab, difficulty, now]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            <TabsTrigger value="upcoming">進行中 & 即將開放</TabsTrigger>
            <TabsTrigger value="active">現在降臨中</TabsTrigger>
            <TabsTrigger value="all">全部排程</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setDifficulty("ALL")}
            aria-pressed={difficulty === "ALL"}
            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              difficulty === "ALL"
                ? "border-zinc-950 bg-zinc-950 text-white"
                : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
            }`}
          >
            全部難度
          </button>
          {difficulties.map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => setDifficulty(diff)}
              aria-pressed={difficulty === diff}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                difficulty === diff
                  ? "border-zinc-950 bg-zinc-950 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
              }`}
            >
              {diff}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 py-14 text-center text-sm text-zinc-500">
          目前此條件下沒有降臨排程。
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const isLive =
              new Date(item.startAt).getTime() <= now && new Date(item.endAt).getTime() >= now;
            const img = resolveMonsterImage(
              item.monster?.cdnImageUrl ?? item.cdnImageUrl,
              item.monster?.sourceImageUrl ?? item.sourceImageUrl,
            );

            return (
              <SpotlightCard key={item.id} className={isLive ? "border-zinc-950 p-4" : "p-4"}>
                <div className="flex items-start gap-3.5">
                  <Link href={`/monsters/${item.monsterNumber}`}>
                    <MonsterAvatar
                      src={img}
                      alt={item.monster?.name ?? item.questName ?? `#${item.monsterNumber}`}
                      size="md"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isLive ? (
                        <Badge variant="live" className="text-[10px]">
                          LIVE
                        </Badge>
                      ) : null}
                      {item.difficulty ? (
                        <Badge variant="secondary" className="text-[10px]">
                          {item.difficulty}
                        </Badge>
                      ) : null}
                      <span className="font-mono text-[11px] text-zinc-400">
                        #{item.monsterNumber}
                      </span>
                    </div>

                    <Link
                      href={`/monsters/${item.monsterNumber}`}
                      className="mt-1 block truncate font-semibold text-zinc-950 hover:underline"
                    >
                      {item.monster?.name ?? item.questName ?? `No.${item.monsterNumber}`}
                    </Link>

                    <p className="mt-1 font-mono text-xs text-zinc-600">
                      {formatTaiwanDate(item.startAt)} {formatTaiwanClock(item.startAt)} –{" "}
                      {formatTaiwanClock(item.endAt)}
                    </p>

                    <div className="mt-2.5 flex items-center gap-3 text-xs text-zinc-500">
                      <a
                        href={buildGoogleCalendarUrl(item)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-zinc-950"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        加入行事曆
                      </a>
                      {item.questUrl ? (
                        <a
                          href={item.questUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:text-zinc-950"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          攻略
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
