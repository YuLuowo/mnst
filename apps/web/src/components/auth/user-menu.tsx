"use client";

import { useAuth } from "@/components/auth/auth-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Calculator, CheckSquare, Cloud, LogOut, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const USER_MENU_LINKS = [
  { href: "/checker", label: "所持 Box & 制霸檢核表", icon: CheckSquare },
  { href: "/tools/ex-counter", label: "EX 周回計數器", icon: Sparkles },
  { href: "/team-builder", label: "隊伍編成與作業分享", icon: Users },
  { href: "/tools/fruits", label: "英雄果實加擊計算機", icon: Calculator },
] as const;

function DiscordIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn("h-5 w-5", className)}
    >
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

export function UserMenu() {
  const { user, loading, syncing, loginWithDiscord, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset fallback when avatar URL changes
  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.image]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (loading) {
    return (
      <div className="flex h-9 items-center justify-center" aria-label="載入登入狀態中">
        <Skeleton className="h-9 w-24 rounded-xl bg-zinc-200/80" />
      </div>
    );
  }

  if (!user) {
    return (
      <button
        type="button"
        onClick={loginWithDiscord}
        title="使用 Discord 登入"
        aria-label="使用 Discord 登入"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#5865F2] px-3.5 text-xs font-medium text-white shadow-xs transition-all hover:bg-[#4752C4] active:scale-95 cursor-pointer"
      >
        <DiscordIcon className="h-4 w-4 shrink-0" />
        <span>Discord 登入</span>
      </button>
    );
  }

  const displayName = user.name ?? user.username ?? "Discord 使用者";
  const initial = displayName.slice(0, 1).toUpperCase();

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="開啟帳號選單"
        title={displayName}
        className={cn(
          "relative inline-flex h-9 w-9 items-center justify-center rounded-full ring-2 transition-all cursor-pointer",
          open ? "ring-zinc-900" : "ring-zinc-200 hover:ring-zinc-400",
        )}
      >
        {user.image && !avatarFailed ? (
          <img
            src={user.image}
            alt={displayName}
            onError={() => setAvatarFailed(true)}
            className="h-9 w-9 rounded-full object-cover"
          />
        ) : (
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white">
            {initial}
          </span>
        )}
        <span
          title={syncing ? "雲端同步中..." : "雲端已同步"}
          className={cn(
            "absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white",
            syncing ? "animate-pulse bg-amber-400" : "bg-emerald-500",
          )}
        />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute right-0 mt-2.5 w-64 origin-top-right rounded-2xl border border-zinc-200/90 bg-white/95 p-1.5 shadow-[0_12px_36px_rgba(0,0,0,0.12)] ring-1 ring-black/[0.04] backdrop-blur-xl"
        >
          {/* User Identity Header */}
          <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
            {user.image && !avatarFailed ? (
              <img
                src={user.image}
                alt={displayName}
                onError={() => setAvatarFailed(true)}
                className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-zinc-200"
              />
            ) : (
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-sm font-semibold text-white">
                {initial}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-zinc-950">{displayName}</p>
              {user.username && user.username !== displayName ? (
                <p className="truncate text-xs text-zinc-400">@{user.username}</p>
              ) : null}
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-500">
                <Cloud
                  className={cn(
                    "h-3 w-3 shrink-0",
                    syncing ? "animate-pulse text-amber-500" : "text-emerald-600",
                  )}
                />
                {syncing ? "雲端同步中..." : "雲端資料已同步"}
              </p>
            </div>
          </div>

          <div className="my-1 border-t border-zinc-100" />

          {/* Personal Management Tools */}
          <div className="px-2 py-1">
            <p className="px-1.5 pb-1 text-[11px] font-medium text-zinc-400">個人管理工具</p>
            <div className="space-y-0.5">
              {USER_MENU_LINKS.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
                >
                  <Icon className="h-3.5 w-3.5 text-zinc-500" />
                  {label}
                </Link>
              ))}
            </div>
          </div>

          <div className="my-1 border-t border-zinc-100" />

          {/* Red Logout Button */}
          <div className="px-1 pb-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                void logout();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              登出帳號
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
