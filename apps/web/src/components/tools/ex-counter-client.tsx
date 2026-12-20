"use client";

import { ShimmerButton } from "@/components/magicui/shimmer-button";
import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { ExQuestEntry } from "@/lib/api";
import { downloadExCounterCardPng } from "@/lib/canvas-export";
import { type ExCounterData, createEmptyExCounter, useExCounters } from "@/lib/ex-counter-store";
import { cn, formatTaiwanTime, resolveMonsterImage } from "@/lib/utils";
import {
  BarChart3,
  Download,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

interface ExCounterClientProps {
  exQuests: Record<string, ExQuestEntry[]>;
}

interface TargetSlot {
  id: string;
  category: string;
  defaultName: string;
  monsterNumber?: number;
  imageUrl: string | null;
}

const CUSTOM_SLOTS: TargetSlot[] = Array.from({ length: 5 }, (_, i) => ({
  id: `custom:${i + 1}`,
  category: "自訂計數",
  defaultName: `自訂計數器 ${i + 1}`,
  imageUrl: null,
}));

export function ExCounterClient({ exQuests }: ExCounterClientProps) {
  const categories = useMemo(() => {
    const dbCategories = Object.keys(exQuests);
    return [...dbCategories, "自訂計數"];
  }, [exQuests]);

  const slotsByCategory = useMemo(() => {
    const map: Record<string, TargetSlot[]> = {};
    for (const [cat, items] of Object.entries(exQuests)) {
      map[cat] = items.map((item) => ({
        id: `ex:${item.monsterNumber}`,
        category: cat,
        defaultName: item.monster.name ?? `No.${item.monsterNumber}`,
        monsterNumber: item.monsterNumber,
        imageUrl: resolveMonsterImage(item.monster.cdnImageUrl, item.monster.sourceImageUrl),
      }));
    }
    map.自訂計數 = CUSTOM_SLOTS;
    return map;
  }, [exQuests]);

  const [selectedCategory, setSelectedCategory] = useState<string>(categories[0] ?? "破界星墓");
  const currentCategorySlots = slotsByCategory[selectedCategory] ?? [];
  const [selectedId, setSelectedId] = useState<string>(
    currentCategorySlots[0]?.id ?? CUSTOM_SLOTS[0]!.id,
  );

  const activeSlot = useMemo(() => {
    for (const slots of Object.values(slotsByCategory)) {
      const found = slots.find((s) => s.id === selectedId);
      if (found) return found;
    }
    return currentCategorySlots[0] ?? CUSTOM_SLOTS[0]!;
  }, [slotsByCategory, selectedId, currentCategorySlots]);

  const {
    counters,
    settings,
    incrementRun,
    decrementRun,
    recordEncounter,
    removeHistoryRecord,
    setManualCounter,
    resetCounter,
    toggleZeroStreakMode,
  } = useExCounters();

  const data = counters[activeSlot.id] ?? createEmptyExCounter();
  const displayName = data.customName?.trim() || activeSlot.defaultName;

  // Encounter modal state
  const [encounterOpen, setEncounterOpen] = useState(false);
  const [drops, setDrops] = useState(2);
  const [treasure, setTreasure] = useState(false);
  const [luckyResult, setLuckyResult] = useState(false);

  // Edit modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editDraft, setEditDraft] = useState<ExCounterData>(data);

  useEffect(() => {
    if (!encounterOpen && !editOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEncounterOpen(false);
        setEditOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [encounterOpen, editOpen]);

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    const first = slotsByCategory[cat]?.[0];
    if (first) setSelectedId(first.id);
  };

  const openEncounterModal = () => {
    setDrops(2);
    setTreasure(false);
    setLuckyResult(false);
    setEncounterOpen(true);
  };

  const submitEncounter = (e: React.FormEvent) => {
    e.preventDefault();
    recordEncounter(activeSlot.id, { drops, treasure, luckyResult });
    setEncounterOpen(false);
  };

  const openEditModal = () => {
    setEditDraft({ ...data });
    setEditOpen(true);
  };

  const submitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    setManualCounter(activeSlot.id, editDraft);
    setEditOpen(false);
  };

  const encounterRate = data.runs > 0 ? ((data.encounters / data.runs) * 100).toFixed(2) : "0.00";
  const wins = Math.max(0, data.encounters - data.defeats);
  const treasureRate = wins > 0 ? ((data.treasureCount / wins) * 100).toFixed(1) : "0.0";
  const luckyRate = wins > 0 ? ((data.luckyResultCount / wins) * 100).toFixed(1) : "0.0";
  const luckPct = Math.min(100, Math.round((data.luck / 99) * 100));

  const avgStreak = useMemo(() => {
    if (data.history.length === 0) return null;
    const total = data.history.reduce((sum, r) => sum + r.streakBefore, 0);
    return (total / data.history.length).toFixed(1);
  }, [data.history]);

  const maxChartStreak = useMemo(() => {
    if (data.history.length === 0) return 1;
    return Math.max(...data.history.map((h) => h.streakBefore), 1);
  }, [data.history]);

  const handleExportPng = () => {
    downloadExCounterCardPng({
      title: displayName,
      category: activeSlot.category,
      runs: data.runs,
      currentStreak: data.currentStreak,
      encounters: data.encounters,
      luck: data.luck,
      defeats: data.defeats,
      treasureCount: data.treasureCount,
      luckyResultCount: data.luckyResultCount,
      minStreak: data.minStreak,
      maxStreak: data.maxStreak,
      historyStreaks: data.history.map((h) => h.streakBefore),
    });
  };

  return (
    <div className="space-y-6">
      {/* Category Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleSelectCategory(cat)}
              className={cn(
                "rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm",
                selectedCategory === cat
                  ? "border-zinc-950 bg-zinc-950 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-950",
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-zinc-600 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.zeroStreakMode}
            onChange={toggleZeroStreakMode}
            className="h-3.5 w-3.5 rounded border-zinc-300 accent-zinc-950"
          />
          連續出現計為 0 場（記錄出現時自動 +1 總場數）
        </label>
      </div>

      {/* Horizontal Avatar Picker */}
      <div className="flex gap-2.5 overflow-x-auto pb-2">
        {currentCategorySlots.map((slot) => {
          const isSelected = slot.id === activeSlot.id;
          const slotData = counters[slot.id];
          const slotLabel = slotData?.customName?.trim() || slot.defaultName;
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => setSelectedId(slot.id)}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer",
                isSelected
                  ? "border-zinc-950 bg-zinc-950 text-white shadow-xs"
                  : "border-zinc-200 bg-white text-zinc-800 hover:border-zinc-400",
              )}
            >
              {slot.imageUrl ? (
                <img
                  src={slot.imageUrl}
                  alt={slotLabel}
                  className="h-9 w-9 rounded-lg border border-zinc-200/30 object-cover"
                />
              ) : (
                <div
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg font-mono text-xs font-bold",
                    isSelected ? "bg-white/15 text-white" : "bg-zinc-100 text-zinc-500",
                  )}
                >
                  EX
                </div>
              )}
              <div className="min-w-0">
                <p className="max-w-28 truncate text-xs font-semibold">{slotLabel}</p>
                <p
                  className={cn(
                    "font-mono text-[10px]",
                    isSelected ? "text-zinc-300" : "text-zinc-400",
                  )}
                >
                  場數 {slotData?.runs ?? 0} · 運 {slotData?.luck ?? 0}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Counter Card */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          {/* Card Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-5">
            <div className="flex items-center gap-3.5">
              <MonsterAvatar src={activeSlot.imageUrl} alt={displayName} size="md" />
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{activeSlot.category}</Badge>
                  {activeSlot.monsterNumber ? (
                    <Link
                      href={`/monsters/${activeSlot.monsterNumber}`}
                      className="font-mono text-xs text-zinc-400 hover:text-zinc-950 hover:underline"
                    >
                      #{activeSlot.monsterNumber} 查看圖鑑 →
                    </Link>
                  ) : null}
                </div>
                <h2 className="mt-1 text-xl font-bold text-zinc-950 sm:text-2xl">{displayName}</h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={openEditModal}>
                <Pencil className="h-3.5 w-3.5" />
                手動編輯
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportPng}>
                <Download className="h-3.5 w-3.5" />
                匯出戰績 PNG
              </Button>
            </div>
          </div>

          {/* Primary 2 Highlight Numbers + Luck Progress */}
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-zinc-950 bg-zinc-950 p-5 text-white">
              <p className="text-xs text-zinc-400">連續未出場數</p>
              <div className="mt-1 flex items-baseline justify-between">
                <span
                  data-testid="ex-current-streak"
                  className="font-mono text-5xl font-bold tracking-tight"
                >
                  {data.currentStreak}
                </span>
                <span className="font-mono text-xs text-zinc-400">總場數 {data.runs} 場</span>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-zinc-500">累計運氣（極運進度）</p>
                <span className="font-mono text-xs font-semibold text-zinc-700">{luckPct}%</span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span
                  data-testid="ex-total-luck"
                  className="font-mono text-4xl font-bold text-zinc-950"
                >
                  {data.luck}
                </span>
                <span className="font-mono text-sm text-zinc-400">/ 99</span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-200">
                <div
                  className="h-full bg-zinc-950 transition-all duration-300"
                  style={{ width: `${luckPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Big Primary Action Buttons */}
          <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <ShimmerButton
              type="button"
              onClick={() => incrementRun(activeSlot.id)}
              className="h-12 text-base"
            >
              <Plus className="h-5 w-5" />
              周回 1 場
            </ShimmerButton>

            <Button
              type="button"
              variant="outline"
              onClick={() => decrementRun(activeSlot.id)}
              disabled={data.runs === 0}
              className="h-12 px-4"
              title="退回 1 場"
            >
              <Minus className="h-4 w-4" />
              退回 1 場
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={openEncounterModal}
              className="h-12 border-zinc-950 text-base font-semibold text-zinc-950 hover:bg-zinc-950 hover:text-white"
            >
              <Sparkles className="h-4 w-4" />
              記錄 EX 出現
            </Button>
          </div>

          {/* Detailed Stats Grid */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-zinc-200 bg-white p-3.5">
              <p className="text-[11px] text-zinc-500">出現次數 / 出現率</p>
              <p className="mt-1 font-mono text-lg font-bold text-zinc-950">{data.encounters}</p>
              <p className="font-mono text-[11px] text-zinc-500">{encounterRate}%</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-3.5">
              <p className="text-[11px] text-zinc-500">最快出現</p>
              <p className="mt-1 font-mono text-lg font-bold text-zinc-950">
                {data.minStreak ?? "—"}
              </p>
              <p className="font-mono text-[11px] text-zinc-400">最少場數</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-3.5">
              <p className="text-[11px] text-zinc-500">最久未出</p>
              <p className="mt-1 font-mono text-lg font-bold text-zinc-950">
                {data.maxStreak ?? "—"}
              </p>
              <p className="font-mono text-[11px] text-zinc-400">平均 {avgStreak ?? "—"} 場</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-3.5">
              <p className="text-[11px] text-zinc-500">挑戰失敗</p>
              <p className="mt-1 font-mono text-lg font-bold text-zinc-950">{data.defeats}</p>
              <p className="font-mono text-[11px] text-zinc-400">0 體不計入率</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-3.5">
              <p className="text-[11px] text-zinc-500">至寶發動</p>
              <p className="mt-1 font-mono text-lg font-bold text-zinc-950">{data.treasureCount}</p>
              <p className="font-mono text-[11px] text-zinc-500">{treasureRate}%</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-3.5">
              <p className="text-[11px] text-zinc-500">結算加倍</p>
              <p className="mt-1 font-mono text-lg font-bold text-zinc-950">
                {data.luckyResultCount}
              </p>
              <p className="font-mono text-[11px] text-zinc-500">{luckyRate}%</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bar Chart & Encounter History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4" />
            歷次出現間隔場數（共 {data.history.length} 次）
          </CardTitle>
          {avgStreak ? (
            <span className="font-mono text-xs text-zinc-500">平均間隔：{avgStreak} 場</span>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-6">
          {data.history.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 py-12 text-center text-sm text-zinc-500">
              尚未有 EX 出現紀錄。點擊上方「周回 1 場」累計場數，出現時點「記錄 EX
              出現」即可自動繪製長條圖！
            </div>
          ) : (
            <>
              {/* Monochrome Bar Chart */}
              <div className="overflow-x-auto pb-2">
                <div className="flex h-48 min-w-[320px] items-end gap-2 border-b border-zinc-200 px-2 pt-6">
                  {data.history.map((rec, idx) => {
                    const heightPct = Math.max(
                      6,
                      Math.round((rec.streakBefore / maxChartStreak) * 100),
                    );
                    return (
                      <div
                        key={rec.id}
                        className="group flex flex-1 min-w-8 max-w-12 flex-col items-center justify-end gap-1.5 h-full"
                        title={`第 ${idx + 1} 次出現：間隔 ${rec.streakBefore} 場 · 掉落 ${rec.drops} 體${rec.treasure ? " · 至寶" : ""}${rec.luckyResult ? " · 結算加倍" : ""}`}
                      >
                        <span className="font-mono text-[11px] font-medium text-zinc-600">
                          {rec.streakBefore}
                        </span>
                        <div
                          className={cn(
                            "w-full rounded-t-md transition-all",
                            rec.defeated
                              ? "border border-dashed border-zinc-500 bg-zinc-200"
                              : "bg-zinc-950 group-hover:bg-zinc-700",
                          )}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="mt-1.5 flex min-w-[320px] gap-2 px-2">
                  {data.history.map((rec, idx) => (
                    <div
                      key={rec.id}
                      className="flex-1 min-w-8 max-w-12 text-center font-mono text-[10px] text-zinc-400"
                    >
                      #{idx + 1}
                    </div>
                  ))}
                </div>
              </div>

              {/* Encounter History List */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-500">出現明細紀錄</p>
                <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200">
                  {[...data.history].reverse().map((rec, revIdx) => {
                    const order = data.history.length - revIdx;
                    return (
                      <div
                        key={rec.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-zinc-950">#{order}</span>
                          <span className="text-zinc-600">
                            間隔{" "}
                            <strong className="font-mono text-zinc-950">{rec.streakBefore}</strong>{" "}
                            場
                          </span>
                          <Badge variant={rec.defeated ? "outline" : "secondary"}>
                            {rec.defeated ? "挑戰失敗 (0 體)" : `掉落 ${rec.drops} 體`}
                          </Badge>
                          {rec.treasure ? <Badge variant="default">至寶</Badge> : null}
                          {rec.luckyResult ? <Badge variant="default">結算加倍</Badge> : null}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[11px] text-zinc-400">
                            {formatTaiwanTime(rec.timestamp)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeHistoryRecord(activeSlot.id, rec.id)}
                            aria-label="刪除此筆出現紀錄"
                            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Encounter Modal */}
      {encounterOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="關閉背景遮罩"
            onClick={() => setEncounterOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          />
          <dialog
            open
            aria-modal="true"
            aria-labelledby="ex-encounter-modal-title"
            className="relative z-10 m-0 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-950 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 id="ex-encounter-modal-title" className="text-lg font-bold text-zinc-950">
                記錄 EX 出現
              </h3>
              <button
                type="button"
                onClick={() => setEncounterOpen(false)}
                aria-label="關閉視窗"
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitEncounter} className="mt-5 space-y-5">
              <div className="rounded-xl bg-zinc-50 p-3.5 text-center text-xs text-zinc-600">
                本次出現前已連續未出：
                <span className="ml-1 font-mono text-base font-bold text-zinc-950">
                  {data.currentStreak}
                </span>{" "}
                場
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-zinc-700">
                  掉落體數（填 0 代表挑戰失敗）
                </span>
                <div className="flex items-center justify-center gap-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setDrops((d) => Math.max(0, d - 1))}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span
                    data-testid="ex-modal-drops"
                    className="w-16 text-center font-mono text-3xl font-bold text-zinc-950"
                  >
                    {drops}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setDrops((d) => d + 1)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={drops === 0}
                  onClick={() => setTreasure((v) => !v)}
                  className={cn(
                    "rounded-xl border py-2.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40",
                    treasure && drops > 0
                      ? "border-zinc-950 bg-zinc-950 text-white"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400",
                  )}
                >
                  至寶發動
                </button>
                <button
                  type="button"
                  disabled={drops === 0}
                  onClick={() => setLuckyResult((v) => !v)}
                  className={cn(
                    "rounded-xl border py-2.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-40",
                    luckyResult && drops > 0
                      ? "border-zinc-950 bg-zinc-950 text-white"
                      : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400",
                  )}
                >
                  結算加倍
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setEncounterOpen(false)}>
                  取消
                </Button>
                <ShimmerButton type="submit">確認記錄</ShimmerButton>
              </div>
            </form>
          </dialog>
        </div>
      ) : null}

      {/* Manual Edit Modal */}
      {editOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="關閉背景遮罩"
            onClick={() => setEditOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
          />
          <dialog
            open
            aria-modal="true"
            aria-labelledby="ex-edit-modal-title"
            className="relative z-10 m-0 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-950 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 id="ex-edit-modal-title" className="text-lg font-bold text-zinc-950">
                手動編輯計數數值
              </h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="關閉視窗"
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-950 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitEdit} className="mt-4 space-y-4">
              {activeSlot.category === "自訂計數" ? (
                <div className="space-y-1">
                  <label htmlFor="edit-custom-name" className="text-xs font-semibold text-zinc-700">
                    自訂計數器名稱
                  </label>
                  <Input
                    id="edit-custom-name"
                    value={editDraft.customName ?? ""}
                    onChange={(e) => setEditDraft({ ...editDraft, customName: e.target.value })}
                    placeholder={activeSlot.defaultName}
                  />
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ["currentStreak", "連續未出場數"],
                    ["runs", "總場數"],
                    ["luck", "累計運氣"],
                    ["encounters", "EX 出現次數"],
                    ["defeats", "挑戰失敗次數"],
                    ["treasureCount", "至寶發動次數"],
                    ["luckyResultCount", "結算加倍次數"],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field} className="space-y-1">
                    <label htmlFor={`edit-${field}`} className="text-xs font-medium text-zinc-600">
                      {label}
                    </label>
                    <Input
                      id={`edit-${field}`}
                      type="number"
                      min={0}
                      value={editDraft[field]}
                      onChange={(e) => {
                        const parsed = Number.parseInt(e.target.value, 10);
                        setEditDraft({
                          ...editDraft,
                          [field]: Number.isFinite(parsed) ? Math.max(0, parsed) : 0,
                        });
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-zinc-100 pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (
                      window.confirm(
                        `確定要將「${displayName}」的所有周回場數與出現紀錄歸零重設嗎？此操作無法復原。`,
                      )
                    ) {
                      resetCounter(activeSlot.id);
                      setEditOpen(false);
                    }
                  }}
                  className="text-zinc-500"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  全部歸零重設
                </Button>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                    取消
                  </Button>
                  <ShimmerButton type="submit">儲存修改</ShimmerButton>
                </div>
              </div>
            </form>
          </dialog>
        </div>
      ) : null}
    </div>
  );
}
