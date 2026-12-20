"use client";

import { ShimmerButton } from "@/components/magicui/shimmer-button";
import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { type MonsterItem, fetchMonsterByNumber, fetchMonsters } from "@/lib/api";
import { downloadTeamCardPng } from "@/lib/canvas-export";
import { cn, resolveMonsterImage } from "@/lib/utils";
import { Check, Download, Link2, Plus, RotateCcw, Search, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface TeamSlot {
  monster: MonsterItem | null;
  memo: string;
}

const SLOT_LABELS = ["1P", "2P", "3P", "4P"] as const;

export function TeamBuilderClient() {
  const searchParams = useSearchParams();

  const [questName, setQuestName] = useState(() => searchParams.get("q") ?? "");
  const [strategyNote, setStrategyNote] = useState(() => searchParams.get("n") ?? "");
  const [slots, setSlots] = useState<TeamSlot[]>([
    { monster: null, memo: searchParams.get("s0") ?? "" },
    { monster: null, memo: searchParams.get("s1") ?? "" },
    { monster: null, memo: searchParams.get("s2") ?? "" },
    { monster: null, memo: searchParams.get("s3") ?? "" },
  ]);

  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerSearched, setPickerSearched] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const [pickerResults, setPickerResults] = useState<MonsterItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [copyNote, setCopyNote] = useState<string | null>(null);
  const lastSharedMRef = useRef<string | null>(null);

  // Hydrate shared team from ?m=9592,7475,8607,3382
  useEffect(() => {
    const rawM = searchParams.get("m");
    if (!rawM || rawM === lastSharedMRef.current) return;
    lastSharedMRef.current = rawM;
    const nums = rawM.split(",").slice(0, 4);
    let cancelled = false;

    void Promise.all(
      nums.map(async (raw) => {
        const num = Number.parseInt(raw, 10);
        if (!Number.isFinite(num) || num <= 0) return null;
        try {
          return await fetchMonsterByNumber(num);
        } catch {
          return null;
        }
      }),
    ).then((loaded) => {
      if (cancelled) return;
      setSlots((prev) =>
        prev.map((slot, idx) => ({
          ...slot,
          monster: loaded[idx] ?? slot.monster,
        })),
      );
    });

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const handlePickerSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pickerQuery.trim();
    if (!trimmed) return;
    setPickerLoading(true);
    setPickerSearched(true);
    setPickerError(null);
    try {
      const data = await fetchMonsters({ q: trimmed, limit: 12 });
      setPickerResults(data.data);
    } catch (err) {
      setPickerResults([]);
      setPickerError(err instanceof Error ? err.message : "搜尋角色失敗，請稍後再試");
    } finally {
      setPickerLoading(false);
    }
  };

  const assignMonster = (monster: MonsterItem) => {
    setSlots((prev) => prev.map((slot, idx) => (idx === activeSlot ? { ...slot, monster } : slot)));
    // Auto-advance to next empty slot if available (wrap around if needed)
    const nextAfter = slots.findIndex((s, idx) => idx > activeSlot && !s.monster);
    const nextAny = slots.findIndex((s, idx) => idx !== activeSlot && !s.monster);
    if (nextAfter !== -1) setActiveSlot(nextAfter);
    else if (nextAny !== -1) setActiveSlot(nextAny);
  };

  const clearSlot = (idx: number) => {
    setSlots((prev) => prev.map((slot, i) => (i === idx ? { monster: null, memo: "" } : slot)));
  };

  const updateMemo = (idx: number, memo: string) => {
    setSlots((prev) => prev.map((slot, i) => (i === idx ? { ...slot, memo } : slot)));
  };

  const buildShareUrl = (): string => {
    const sp = new URLSearchParams();
    const numbers = slots.map((s) => (s.monster ? String(s.monster.number) : "")).join(",");
    if (slots.some((s) => s.monster)) sp.set("m", numbers);
    if (questName.trim()) sp.set("q", questName.trim());
    if (strategyNote.trim()) sp.set("n", strategyNote.trim());
    slots.forEach((s, idx) => {
      if (s.memo.trim()) sp.set(`s${idx}`, s.memo.trim());
    });
    const base =
      typeof window !== "undefined"
        ? `${window.location.origin}/team-builder`
        : "https://mnst.yuluowo.com/team-builder";
    const qs = sp.toString();
    return qs ? `${base}?${qs}` : base;
  };

  const handleCopyShareLink = async () => {
    const url = buildShareUrl();
    const numbers = slots.map((s) => (s.monster ? String(s.monster.number) : "")).join(",");
    if (slots.some((s) => s.monster)) {
      lastSharedMRef.current = numbers;
    }
    setCopyNote(null);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.history.replaceState(null, "", url);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.history.replaceState(null, "", url);
      setCopyNote("已更新網址列，請直接複製瀏覽器網址分享。");
    }
  };

  const handleExportPng = () => {
    downloadTeamCardPng(
      questName,
      strategyNote,
      slots.map((s, i) => ({
        slotLabel: SLOT_LABELS[i]!,
        number: s.monster?.number ?? null,
        name: s.monster?.name ?? "未選擇角色",
        memo: s.memo,
      })),
    );
  };

  const handleReset = () => {
    setQuestName("");
    setStrategyNote("");
    setSlots([
      { monster: null, memo: "" },
      { monster: null, memo: "" },
      { monster: null, memo: "" },
      { monster: null, memo: "" },
    ]);
    setActiveSlot(0);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/team-builder");
    }
  };

  return (
    <div className="space-y-8">
      {/* Meta Inputs & Actions */}
      <Card>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="team-quest-name" className="text-xs font-semibold text-zinc-700">
                關卡名稱 / 隊伍標題
              </label>
              <Input
                id="team-quest-name"
                value={questName}
                onChange={(e) => setQuestName(e.target.value)}
                placeholder="例如：破界星墓・偏方低配隊"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="team-strategy-note" className="text-xs font-semibold text-zinc-700">
                攻略 / 偏方總備註
              </label>
              <Input
                id="team-strategy-note"
                value={strategyNote}
                onChange={(e) => setStrategyNote(e.target.value)}
                placeholder="例如：王一開 1P SS、全隊配對木紋章..."
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-zinc-100 pt-4">
            <Button type="button" variant="outline" size="sm" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              重設隊伍
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleExportPng}>
              <Download className="h-3.5 w-3.5" />
              匯出隊伍圖卡 PNG
            </Button>
            <ShimmerButton type="button" onClick={handleCopyShareLink} className="h-8 px-4 text-xs">
              {copied ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
              {copied ? "已複製分享連結" : "複製分享連結"}
            </ShimmerButton>
          </div>
          {copyNote ? <p className="text-right text-xs text-zinc-500">{copyNote}</p> : null}
        </CardContent>
      </Card>

      {/* 4 Team Slots */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {slots.map((slot, idx) => {
          const isSelected = activeSlot === idx;
          const img = resolveMonsterImage(slot.monster?.cdnImageUrl, slot.monster?.sourceImageUrl);

          return (
            <div
              key={SLOT_LABELS[idx]}
              className={cn(
                "rounded-xl border p-4 text-left transition-all",
                isSelected
                  ? "border-zinc-950 bg-zinc-50/70 ring-1 ring-zinc-950"
                  : "border-zinc-200 bg-white hover:border-zinc-400",
              )}
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActiveSlot(idx)}
                  className="inline-flex items-center gap-2 cursor-pointer"
                >
                  <Badge variant={isSelected ? "default" : "secondary"}>{SLOT_LABELS[idx]}</Badge>
                  <span className="text-[11px] text-zinc-400">
                    {isSelected ? "目前選取中" : "點擊切換此格"}
                  </span>
                </button>
                {slot.monster ? (
                  <button
                    type="button"
                    onClick={() => clearSlot(idx)}
                    aria-label={`清除 ${SLOT_LABELS[idx]}`}
                    className="rounded p-1 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-950 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              {slot.monster ? (
                <div className="mt-3 flex items-center gap-3">
                  <MonsterAvatar
                    src={img}
                    alt={slot.monster.name ?? `#${slot.monster.number}`}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/monsters/${slot.monster.number}`}
                      className="block truncate text-sm font-semibold text-zinc-950 hover:underline"
                    >
                      {slot.monster.name ?? `No.${slot.monster.number}`}
                    </Link>
                    <p className="font-mono text-xs text-zinc-400">
                      #{slot.monster.number}
                      {slot.monster.element ? ` · ${slot.monster.element}` : ""}
                    </p>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveSlot(idx)}
                  className="mt-3 flex h-16 w-full items-center justify-center rounded-lg border border-dashed border-zinc-300 text-xs text-zinc-400 transition-colors hover:border-zinc-500 hover:text-zinc-700 cursor-pointer"
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  從下方搜尋加入角色
                </button>
              )}

              <div className="mt-3">
                <Input
                  value={slot.memo}
                  onChange={(e) => updateMemo(idx, e.target.value)}
                  aria-label={`${SLOT_LABELS[idx]} 果實與備註`}
                  placeholder="果實 / 紋章 / 備註..."
                  className="h-8 text-xs"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Monster Picker */}
      <Card>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-zinc-950">
              搜尋角色並放入 <span className="underline">{SLOT_LABELS[activeSlot]}</span>
            </h2>
            <span className="text-xs text-zinc-500">點擊上方任一隊伍格可切換放入位置</span>
          </div>

          <form onSubmit={handlePickerSearch} className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                type="search"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="輸入角色名稱或圖鑑編號（例如：9592、奧丁、妮娜）..."
                className="pl-10"
              />
            </div>
            <ShimmerButton type="submit" disabled={pickerLoading}>
              <Search className="h-4 w-4" />
              {pickerLoading ? "搜尋中..." : "搜尋角色"}
            </ShimmerButton>
          </form>

          {pickerError ? (
            <p className="rounded-xl border border-zinc-900 bg-zinc-50 px-4 py-3 text-xs text-zinc-900">
              {pickerError}
            </p>
          ) : pickerResults.length > 0 ? (
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {pickerResults.map((monster) => {
                const img = resolveMonsterImage(monster.cdnImageUrl, monster.sourceImageUrl);
                return (
                  <button
                    key={monster.number}
                    type="button"
                    onClick={() => assignMonster(monster)}
                    className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3 text-left transition-colors hover:border-zinc-950 hover:bg-zinc-50 cursor-pointer"
                  >
                    <MonsterAvatar src={img} alt={monster.name ?? `#${monster.number}`} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-zinc-950">
                        {monster.name ?? `No.${monster.number}`}
                      </p>
                      <p className="font-mono text-[11px] text-zinc-400">
                        #{monster.number}
                        {monster.element ? ` · ${monster.element}` : ""}
                        {monster.battleType ? ` · ${monster.battleType}` : ""}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[10px]">
                      放入 {SLOT_LABELS[activeSlot]}
                    </Badge>
                  </button>
                );
              })}
            </div>
          ) : pickerSearched && !pickerLoading ? (
            <p className="text-xs text-zinc-500">
              找不到符合條件的角色，請嘗試其他關鍵字或圖鑑編號。
            </p>
          ) : (
            <p className="text-xs text-zinc-400">
              輸入角色名稱或編號並點擊「搜尋角色」，即可挑選角色組成 4 人隊伍。
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
