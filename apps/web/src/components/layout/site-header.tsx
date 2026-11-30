"use client";

import { useAuth } from "@/components/auth/auth-provider";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { cn } from "@/lib/utils";
import {
  BookOpen,
  Calculator,
  CalendarClock,
  CheckSquare,
  Cloud,
  Flame,
  Home,
  LogIn,
  LogOut,
  Menu,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const DATA_LINKS = [
  {
    href: "/monsters",
    title: "怪物圖鑑與多陷阱篩選",
    description: "收錄 4,300+ 隻繁中圖鑑，支援屬性、星等、擊種與多陷阱交集反查。",
    icon: BookOpen,
  },
  {
    href: "/schedules",
    title: "絕級降臨排程",
    description: "自動換算台灣時間（UTC+8），查看現在降臨中與近期超絕～黎絕排程。",
    icon: CalendarClock,
  },
  {
    href: "/quests",
    title: "破界星墓 & EX 關卡一覽",
    description: "整理最新破界星墓組別關卡，以及天魔、禁忌、超爆絕 EX 角色列表。",
    icon: Flame,
  },
] as const;

const TOOL_LINKS = [
  {
    href: "/tools/ex-counter",
    title: "EX 周回計數器",
    description: "記錄總場數、連續未出場數、出現率與至寶/結算加倍，附長條圖與 PNG 匯出。",
    icon: Sparkles,
  },
  {
    href: "/checker",
    title: "所持 Box & 制霸檢核表",
    description: "標記破界星墓通關與 EX 制霸進度、管理個人角色 Box 並匯出圖卡。",
    icon: CheckSquare,
  },
  {
    href: "/team-builder",
    title: "隊伍編成與作業分享",
    description: "挑選 4 人隊伍與果實備註，一鍵生成分享網址或隊伍 PNG 作業圖。",
    icon: Users,
  },
  {
    href: "/tools/fruits",
    title: "英雄果實加擊計算機",
    description: "自動計算同族、擊種、戰型加擊疊加總量並偵測重複無效果實。",
    icon: Calculator,
  },
] as const;

const MOBILE_BOTTOM_ITEMS = [
  { href: "/", label: "首頁", icon: Home },
  { href: "/monsters", label: "圖鑑", icon: BookOpen },
  { href: "/schedules", label: "排程", icon: CalendarClock },
  { href: "/tools/ex-counter", label: "EX計數", icon: Sparkles },
  { href: "/checker", label: "檢核表", icon: CheckSquare },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, loading, syncing, loginWithDiscord, logout } = useAuth();

  const isDataActive = DATA_LINKS.some((item) => pathname.startsWith(item.href));
  const isToolActive = TOOL_LINKS.some((item) => pathname.startsWith(item.href));

  return (
    <>
      {/* Raycast-style floating glassmorphism navbar with shadcn NavigationMenu */}
      <div className="pointer-events-none sticky top-3 z-40 px-4 sm:top-4 sm:px-6">
        <header className="pointer-events-auto mx-auto flex h-16 max-w-6xl items-center justify-between rounded-2xl border border-zinc-200/80 bg-white/75 px-4 shadow-[0_8px_30px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.03] backdrop-blur-xl backdrop-saturate-150 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-3 font-bold tracking-wider">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 font-mono text-sm font-bold text-white shadow-xs">
              M
            </span>
            <span className="text-lg text-zinc-950">MNST</span>
          </Link>

          {/* Desktop shadcn NavigationMenu */}
          <div className="hidden md:block">
            <NavigationMenu>
              <NavigationMenuList>
                <NavigationMenuItem>
                  <NavigationMenuLink asChild>
                    <Link
                      href="/"
                      className={cn(
                        "inline-flex h-10 items-center gap-1.5 rounded-xl px-4 py-2 text-[15px] font-medium transition-colors",
                        pathname === "/"
                          ? "bg-zinc-950 text-white shadow-xs"
                          : "text-zinc-600 hover:bg-zinc-900/5 hover:text-zinc-950",
                      )}
                    >
                      <Home className="h-4 w-4" />
                      首頁
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>

                <NavigationMenuItem>
                  <NavigationMenuTrigger
                    className={cn(
                      isDataActive &&
                        "bg-zinc-950 text-white hover:bg-zinc-800 hover:text-white data-[state=open]:bg-zinc-950 data-[state=open]:text-white",
                    )}
                  >
                    資料查詢
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <ul className="grid w-[460px] gap-2 p-3">
                      {DATA_LINKS.map(({ href, title, description, icon: Icon }) => {
                        const active = pathname.startsWith(href);
                        return (
                          <li key={href}>
                            <NavigationMenuLink asChild>
                              <Link
                                href={href}
                                className={cn(
                                  "flex items-start gap-3 rounded-xl p-3 transition-colors",
                                  active
                                    ? "bg-zinc-100 text-zinc-950"
                                    : "hover:bg-zinc-50 text-zinc-900",
                                )}
                              >
                                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-900">
                                  <Icon className="h-4 w-4" />
                                </span>
                                <div className="space-y-0.5">
                                  <div className="text-sm font-semibold leading-none text-zinc-950">
                                    {title}
                                  </div>
                                  <p className="text-xs leading-relaxed text-zinc-500">
                                    {description}
                                  </p>
                                </div>
                              </Link>
                            </NavigationMenuLink>
                          </li>
                        );
                      })}
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>

                <NavigationMenuItem>
                  <NavigationMenuTrigger
                    className={cn(
                      isToolActive &&
                        "bg-zinc-950 text-white hover:bg-zinc-800 hover:text-white data-[state=open]:bg-zinc-950 data-[state=open]:text-white",
                    )}
                  >
                    攻略工具
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <ul className="grid w-[560px] grid-cols-2 gap-2 p-3">
                      {TOOL_LINKS.map(({ href, title, description, icon: Icon }) => {
                        const active = pathname.startsWith(href);
                        return (
                          <li key={href}>
                            <NavigationMenuLink asChild>
                              <Link
                                href={href}
                                className={cn(
                                  "flex h-full items-start gap-3 rounded-xl p-3 transition-colors",
                                  active
                                    ? "bg-zinc-100 text-zinc-950"
                                    : "hover:bg-zinc-50 text-zinc-900",
                                )}
                              >
                                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-900">
                                  <Icon className="h-4 w-4" />
                                </span>
                                <div className="space-y-1">
                                  <div className="text-sm font-semibold leading-tight text-zinc-950">
                                    {title}
                                  </div>
                                  <p className="text-xs leading-relaxed text-zinc-500">
                                    {description}
                                  </p>
                                </div>
                              </Link>
                            </NavigationMenuLink>
                          </li>
                        );
                      })}
                    </ul>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              </NavigationMenuList>
            </NavigationMenu>
          </div>

          {/* Desktop Auth Control + Mobile Drawer Trigger */}
          <div className="flex items-center gap-2">
            {!loading ? (
              user ? (
                <div className="flex items-center gap-2">
                  <div className="hidden items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50/80 px-2.5 py-1 sm:flex">
                    {user.image ? (
                      <img
                        src={user.image}
                        alt={user.name ?? user.username ?? "User"}
                        className="h-6 w-6 rounded-full object-cover"
                      />
                    ) : null}
                    <span className="max-w-24 truncate text-xs font-medium text-zinc-800">
                      {user.name ?? user.username}
                    </span>
                    <span
                      title={syncing ? "雲端同步中..." : "雲端已同步"}
                      className="inline-flex items-center text-zinc-400"
                    >
                      <Cloud
                        className={cn("h-3.5 w-3.5", syncing && "animate-pulse text-zinc-950")}
                      />
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    title="登出"
                    className="inline-flex h-9 items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">登出</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={loginWithDiscord}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-zinc-800 cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Discord 登入
                </button>
              )
            ) : null}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="展開選單"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-200 bg-white/80 text-zinc-700 hover:text-zinc-950 md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Mobile Expandable Dropdown Panel */}
        {mobileMenuOpen ? (
          <div className="pointer-events-auto mx-auto mt-2 max-w-6xl rounded-2xl border border-zinc-200 bg-white/95 p-4 shadow-xl backdrop-blur-xl md:hidden">
            <div className="space-y-4">
              <div>
                <p className="mb-2 px-2 text-xs font-semibold text-zinc-400">資料查詢</p>
                <div className="grid gap-1">
                  {DATA_LINKS.map(({ href, title, icon: Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100"
                    >
                      <Icon className="h-4 w-4 text-zinc-500" />
                      {title}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="border-t border-zinc-100 pt-3">
                <p className="mb-2 px-2 text-xs font-semibold text-zinc-400">攻略工具</p>
                <div className="grid gap-1">
                  {TOOL_LINKS.map(({ href, title, icon: Icon }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-100"
                    >
                      <Icon className="h-4 w-4 text-zinc-500" />
                      {title}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="行動版底部導覽"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200/80 bg-white/85 backdrop-blur-xl md:hidden"
      >
        <div className="grid grid-cols-5">
          {MOBILE_BOTTOM_ITEMS.map(({ href, label, icon: Icon }) => {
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
