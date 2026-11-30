"use client";

import { cn } from "@/lib/utils";
import { BookOpen, Calculator, CalendarClock, CheckSquare, Flame, Home, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "首頁", icon: Home },
  { href: "/monsters", label: "圖鑑篩選", icon: BookOpen },
  { href: "/schedules", label: "降臨排程", icon: CalendarClock },
  { href: "/quests", label: "星墓 / EX", icon: Flame },
  { href: "/checker", label: "檢核表", icon: CheckSquare },
  { href: "/team-builder", label: "隊伍編成", icon: Users },
  { href: "/tools/fruits", label: "加擊計算", icon: Calculator },
] as const;

const MOBILE_NAV_ITEMS = [
  { href: "/", label: "首頁", icon: Home },
  { href: "/monsters", label: "圖鑑", icon: BookOpen },
  { href: "/schedules", label: "排程", icon: CalendarClock },
  { href: "/checker", label: "檢核表", icon: CheckSquare },
  { href: "/team-builder", label: "隊伍", icon: Users },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <>
      {/* Raycast-style floating glassmorphism navbar */}
      <div className="pointer-events-none sticky top-3 z-40 px-4 sm:top-4 sm:px-6">
        <header className="pointer-events-auto mx-auto flex h-16 max-w-6xl items-center justify-between rounded-2xl border border-zinc-200/80 bg-white/75 px-4 shadow-[0_8px_30px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.03] backdrop-blur-xl backdrop-saturate-150 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-3 font-bold tracking-wider">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 font-mono text-sm font-bold text-white shadow-xs">
              M
            </span>
            <span className="text-lg text-zinc-950">MNST</span>
          </Link>

          <nav aria-label="主導覽列" className="hidden items-center gap-1 lg:flex">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all",
                    active
                      ? "bg-zinc-950 text-white shadow-xs"
                      : "text-zinc-600 hover:bg-zinc-900/5 hover:text-zinc-950",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 lg:hidden">
            <Link
              href="/quests"
              className="inline-flex items-center rounded-xl border border-zinc-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
            >
              星墓/EX
            </Link>
            <Link
              href="/tools/fruits"
              className="inline-flex items-center rounded-xl border border-zinc-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-zinc-400 hover:text-zinc-950"
            >
              加擊計算
            </Link>
          </div>
        </header>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="行動版底部導覽"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200/80 bg-white/85 backdrop-blur-xl lg:hidden"
      >
        <div className="grid grid-cols-5">
          {MOBILE_NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors",
                  active ? "text-zinc-950" : "text-zinc-400",
                )}
              >
                <Icon className={cn("h-4 w-4", active && "stroke-[2.5]")} />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
