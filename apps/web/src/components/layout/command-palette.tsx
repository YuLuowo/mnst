"use client";

import { MonsterAvatar } from "@/components/monsters/monster-avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { type MonsterItem, fetchMonsters } from "@/lib/api";
import { cn, resolveMonsterImage } from "@/lib/utils";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Calculator,
  CalendarClock,
  CheckSquare,
  CornerDownLeft,
  Flame,
  Gift,
  Home,
  type LucideIcon,
  Search,
  Sparkles,
  Swords,
  Users,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface NavCommandItem {
  id: string;
  href: string;
  title: string;
  description: string;
  group: "資料查詢" | "攻略工具與其他";
  icon: LucideIcon;
  keywords: string[];
}

const NAV_COMMANDS: NavCommandItem[] = [
  {
    id: "nav-home",
    href: "/",
    title: "首頁",
    description: "返回 MNST 怪物彈珠資料與工具總覽",
    group: "資料查詢",
    icon: Home,
    keywords: ["首頁", "主頁", "home", "mnst"],
  },
  {
    id: "nav-monsters",
    href: "/monsters",
    title: "怪物彈珠圖鑑與多陷阱篩選",
    description: "9,300+ 全形態角色查詢、多陷阱交集與日文名稱反查",
    group: "資料查詢",
    icon: BookOpen,
    keywords: ["圖鑑", "怪物", "角色", "陷阱", "反查", "篩選", "monsters", "search"],
  },
  {
    id: "nav-schedules",
    href: "/schedules",
    title: "絕級降臨排程",
    description: "自動換算台灣時間（UTC+8），查看現在降臨中與近期排程",
    group: "資料查詢",
    icon: CalendarClock,
    keywords: ["排程", "降臨", "時間表", "台灣時間", "超絕", "爆絕", "轟絕", "黎絕", "schedule"],
  },
  {
    id: "nav-zekkyu",
    href: "/zekkyu",
    title: "絕級關卡一覽",
    description: "彙整全部黎絕、轟絕、爆絕、超絕與超絕・廻關卡",
    group: "資料查詢",
    icon: Swords,
    keywords: ["絕級", "黎絕", "轟絕", "爆絕", "超絕", "超絕廻", "zekkyu"],
  },
  {
    id: "nav-quests",
    href: "/quests",
    title: "高難度關卡總覽",
    description: "破界星墓、天魔的孤城、禁忌之獄、未開、霸者之塔與 EX",
    group: "資料查詢",
    icon: Flame,
    keywords: [
      "高難度",
      "破界星墓",
      "星墓",
      "天魔",
      "天魔的孤城",
      "禁忌",
      "禁忌之獄",
      "未開",
      "霸者之塔",
      "ex",
      "quests",
    ],
  },
  {
    id: "nav-events",
    href: "/events",
    title: "聯動與活動一覽",
    description: "歷代聯動合作作品與近期轉蛋、降臨、解禁活動日曆",
    group: "資料查詢",
    icon: Gift,
    keywords: ["聯動", "合作", "活動", "日曆", "轉蛋", "collab", "events"],
  },
  {
    id: "nav-ex-counter",
    href: "/tools/ex-counter",
    title: "EX 周回計數器",
    description: "記錄總場數、連續未出場數、至寶／結算加倍與長條圖",
    group: "攻略工具與其他",
    icon: Sparkles,
    keywords: ["ex", "計數", "計數器", "周回", "星墓", "至寶", "極運", "counter"],
  },
  {
    id: "nav-checker",
    href: "/checker",
    title: "所持 Box & 制霸檢核表",
    description: "標記破界星墓與 EX 制霸進度、管理角色 Box 並匯出圖卡",
    group: "攻略工具與其他",
    icon: CheckSquare,
    keywords: ["box", "檢核", "檢核表", "制霸", "所持", "破界星墓", "checker"],
  },
  {
    id: "nav-team-builder",
    href: "/team-builder",
    title: "隊伍編成與作業分享",
    description: "挑選 4 人隊伍與果實備註，生成分享網址或 PNG 作業圖",
    group: "攻略工具與其他",
    icon: Users,
    keywords: ["隊伍", "編成", "組隊", "作業", "分享", "team"],
  },
  {
    id: "nav-fruits",
    href: "/tools/fruits",
    title: "英雄果實加擊計算機",
    description: "計算同族、擊種、戰型加擊疊加總量並偵測重複無效果實",
    group: "攻略工具與其他",
    icon: Calculator,
    keywords: ["果實", "英雄果實", "加擊", "計算機", "同族", "擊種", "戰型", "fruits"],
  },
  {
    id: "nav-bot",
    href: "/bot",
    title: "Discord Bot 指令教學與邀請",
    description: "使用 /ex、/monster、/search、/schedule 與網頁雲端同步",
    group: "攻略工具與其他",
    icon: Bot,
    keywords: ["bot", "discord", "機器人", "指令", "同步", "邀請"],
  },
];

type PaletteEntry =
  | { type: "nav"; key: string; href: string; item: NavCommandItem }
  | { type: "monster"; key: string; href: string; monster: MonsterItem }
  | { type: "fallback"; key: string; href: string; query: string };

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [monsters, setMonsters] = useState<MonsterItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const requestIdRef = useRef(0);

  const trimmedQuery = query.trim();

  const closePalette = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  // Global Cmd+K / Ctrl+K shortcut & Escape close
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [open, onOpenChange]);

  // Lock background scroll, auto-focus on open, reset state on close
  useEffect(() => {
    if (!open) {
      requestIdRef.current += 1;
      setQuery("");
      setMonsters([]);
      setLoading(false);
      setSearchError(null);
      setActiveIndex(0);
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const rafId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Debounced live monster search with stale-request guard
  useEffect(() => {
    if (!open) return;
    if (!trimmedQuery) {
      requestIdRef.current += 1;
      setMonsters([]);
      setLoading(false);
      setSearchError(null);
      return;
    }

    const reqId = ++requestIdRef.current;
    setLoading(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const res = await fetchMonsters({ q: trimmedQuery, limit: 8 });
        if (reqId !== requestIdRef.current) return;
        setMonsters(res.data);
      } catch (err) {
        if (reqId !== requestIdRef.current) return;
        setMonsters([]);
        setSearchError(err instanceof Error ? err.message : "查詢怪物失敗，請稍後再試");
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
        }
      }
    }, 220);

    return () => window.clearTimeout(timer);
  }, [open, trimmedQuery]);

  const matchedNavItems = useMemo(() => {
    if (!trimmedQuery) return NAV_COMMANDS;
    const normalized = trimmedQuery.toLowerCase();
    return NAV_COMMANDS.filter(
      (item) =>
        item.title.toLowerCase().includes(normalized) ||
        item.description.toLowerCase().includes(normalized) ||
        item.href.toLowerCase().includes(normalized) ||
        item.keywords.some((kw) => kw.toLowerCase().includes(normalized)),
    );
  }, [trimmedQuery]);

  // Build ordered flat list for seamless keyboard navigation
  const sections = useMemo(() => {
    const groups: Array<{ label: string; entries: PaletteEntry[] }> = [];

    if (!trimmedQuery) {
      const dataNav = NAV_COMMANDS.filter((i) => i.group === "資料查詢").map(
        (item): PaletteEntry => ({ type: "nav", key: item.id, href: item.href, item }),
      );
      const toolNav = NAV_COMMANDS.filter((i) => i.group === "攻略工具與其他").map(
        (item): PaletteEntry => ({ type: "nav", key: item.id, href: item.href, item }),
      );
      groups.push({ label: "資料查詢", entries: dataNav });
      groups.push({ label: "攻略工具與其他", entries: toolNav });
      return groups;
    }

    if (matchedNavItems.length > 0) {
      groups.push({
        label: "快速前往",
        entries: matchedNavItems.map(
          (item): PaletteEntry => ({ type: "nav", key: item.id, href: item.href, item }),
        ),
      });
    }

    const monsterEntries: PaletteEntry[] = monsters.map((monster) => ({
      type: "monster",
      key: `monster-${monster.number}`,
      href: `/monsters/${monster.number}`,
      monster,
    }));

    monsterEntries.push({
      type: "fallback",
      key: `fallback-${trimmedQuery}`,
      href: `/monsters?searched=1&q=${encodeURIComponent(trimmedQuery)}`,
      query: trimmedQuery,
    });

    groups.push({
      label: "怪物彈珠圖鑑",
      entries: monsterEntries,
    });

    return groups;
  }, [trimmedQuery, matchedNavItems, monsters]);

  const flatEntries = useMemo(() => sections.flatMap((s) => s.entries), [sections]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset selection when result set changes
  useEffect(() => {
    setActiveIndex(0);
  }, [trimmedQuery, monsters]);

  useEffect(() => {
    const el = itemRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex]);

  const selectEntry = useCallback(
    (entry: PaletteEntry) => {
      closePalette();
      router.push(entry.href);
    },
    [closePalette, router],
  );

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flatEntries.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % flatEntries.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flatEntries.length === 0) return;
      setActiveIndex((prev) => (prev - 1 + flatEntries.length) % flatEntries.length);
    } else if (e.key === "Enter") {
      const target = flatEntries[activeIndex];
      if (!target) return;
      e.preventDefault();
      selectEntry(target);
    }
  };

  if (!open) return null;

  let runningIndex = 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="關閉快速搜尋視窗"
        onClick={closePalette}
        className="fixed inset-0 bg-zinc-950/35 backdrop-blur-xs transition-opacity"
      />

      {/* Command Palette Dialog */}
      <dialog
        open
        aria-modal="true"
        aria-label="全域快速搜尋"
        className="relative z-10 m-0 flex w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 p-0 text-zinc-950 shadow-[0_24px_80px_rgba(0,0,0,0.18)] ring-1 ring-black/[0.04] backdrop-blur-2xl"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-zinc-200/80 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="搜尋怪物名稱、編號，或快速跳轉頁面與工具..."
            aria-label="搜尋怪物或頁面"
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="清除搜尋文字"
              className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={closePalette}
            aria-label="關閉快速搜尋"
            className="hidden rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900 sm:inline-flex cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Results Body */}
        <div className="max-h-[min(60vh,440px)] overflow-y-auto p-2">
          {sections.map((section) => {
            const isMonsterSection = section.label === "怪物彈珠圖鑑";
            return (
              <div key={section.label} className="mb-2 last:mb-0">
                <div className="flex items-center justify-between px-2.5 py-1.5">
                  <span className="text-[11px] font-semibold tracking-wide text-zinc-400">
                    {section.label}
                  </span>
                  {isMonsterSection && loading ? (
                    <span className="text-[11px] text-zinc-400">搜尋中...</span>
                  ) : null}
                </div>

                {isMonsterSection && loading && monsters.length === 0 ? (
                  <div className="space-y-1.5 px-2 pb-1.5">
                    {["sk-1", "sk-2", "sk-3"].map((id) => (
                      <div key={id} className="flex items-center gap-3 rounded-xl px-2 py-2">
                        <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
                        <div className="flex-1 space-y-1.5">
                          <Skeleton className="h-3.5 w-1/3" />
                          <Skeleton className="h-3 w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {isMonsterSection && searchError ? (
                  <p className="mx-2 mb-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
                    {searchError}
                  </p>
                ) : null}

                <div className="space-y-0.5">
                  {section.entries.map((entry) => {
                    const idx = runningIndex++;
                    const isActive = idx === activeIndex;

                    if (entry.type === "nav") {
                      const Icon = entry.item.icon;
                      return (
                        <button
                          key={entry.key}
                          ref={(el) => {
                            itemRefs.current[idx] = el;
                          }}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => selectEntry(entry)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer",
                            isActive
                              ? "bg-zinc-100 text-zinc-950"
                              : "text-zinc-700 hover:bg-zinc-50",
                          )}
                        >
                          <span
                            className={cn(
                              "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                              isActive
                                ? "border-zinc-950 bg-zinc-950 text-white"
                                : "border-zinc-200 bg-white text-zinc-700",
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-zinc-950">
                              {entry.item.title}
                            </p>
                            <p className="truncate text-xs text-zinc-500">
                              {entry.item.description}
                            </p>
                          </div>
                          {isActive ? (
                            <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                          ) : null}
                        </button>
                      );
                    }

                    if (entry.type === "monster") {
                      const m = entry.monster;
                      const img = resolveMonsterImage(m.cdnImageUrl, m.sourceImageUrl);
                      return (
                        <button
                          key={entry.key}
                          ref={(el) => {
                            itemRefs.current[idx] = el;
                          }}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => selectEntry(entry)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer",
                            isActive
                              ? "bg-zinc-100 text-zinc-950"
                              : "text-zinc-700 hover:bg-zinc-50",
                          )}
                        >
                          <MonsterAvatar
                            src={img}
                            alt={m.name ?? `No.${m.number}`}
                            size="sm"
                            className="h-10 w-10"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-semibold text-zinc-950">
                                {m.name ?? `No.${m.number}`}
                              </span>
                              <span className="shrink-0 font-mono text-[11px] text-zinc-400">
                                #{m.number}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1">
                              {m.element ? (
                                <Badge
                                  variant="outline"
                                  className="bg-white px-1.5 py-0 text-[10px]"
                                >
                                  {m.element}
                                </Badge>
                              ) : null}
                              {m.evolution ? (
                                <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                                  {m.evolution}
                                </Badge>
                              ) : null}
                              {m.battleType ? (
                                <span className="text-[11px] text-zinc-500">{m.battleType}</span>
                              ) : null}
                            </div>
                          </div>
                          {isActive ? (
                            <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                          ) : null}
                        </button>
                      );
                    }

                    return (
                      <button
                        key={entry.key}
                        ref={(el) => {
                          itemRefs.current[idx] = el;
                        }}
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => selectEntry(entry)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors cursor-pointer",
                          isActive ? "bg-zinc-950 text-white" : "text-zinc-800 hover:bg-zinc-100",
                        )}
                      >
                        <span
                          className={cn(
                            "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
                            isActive
                              ? "border-white/20 bg-white/10 text-white"
                              : "border-zinc-200 bg-white text-zinc-700",
                          )}
                        >
                          <Search className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">
                          在怪物彈珠圖鑑中搜尋「{entry.query}」
                        </span>
                        <ArrowRight
                          className={cn(
                            "h-4 w-4 shrink-0",
                            isActive ? "text-zinc-300" : "text-zinc-400",
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Keyboard Shortcut Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/80 px-4 py-2 text-[11px] text-zinc-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-zinc-200 bg-white px-1 py-0.5 font-mono text-[10px] text-zinc-600">
                ↑↓
              </kbd>
              切換項目
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-zinc-200 bg-white px-1 py-0.5 font-mono text-[10px] text-zinc-600">
                ↵
              </kbd>
              前往
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-zinc-200 bg-white px-1 py-0.5 font-mono text-[10px] text-zinc-600">
                ESC
              </kbd>
              關閉
            </span>
          </div>
          <span className="font-mono text-[10px] text-zinc-400">MNST 快速搜尋</span>
        </div>
      </dialog>
    </div>
  );
}
