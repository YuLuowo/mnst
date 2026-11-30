"use client";

import { API_BASE_URL } from "@/lib/api";
import { EX_COUNTER_SYNC_EVENT, type ExCounterMap } from "@/lib/ex-counter-store";
import type { QuestProgressMap } from "@/lib/local-store";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type * as React from "react";

export interface AuthUser {
  id: string;
  discordId: string | null;
  username: string | null;
  name: string | null;
  image: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  syncing: boolean;
  loginWithDiscord: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  syncing: false,
  loginWithDiscord: () => {},
  logout: async () => {},
});

const OWNED_KEY = "mnst:owned-monsters:v1";
const PROGRESS_KEY = "mnst:quest-progress:v1";
const EX_KEY = "mnst:ex-counter:v1";
const SYNCED_USER_KEY = "mnst:synced-user-id:v1";
const LOCAL_SYNC_EVENT = "mnst:local-store-updated";

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const isHydratingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pushAllToCloud = useCallback(async () => {
    if (isHydratingRef.current) return;
    setSyncing(true);
    try {
      const ownedMonsters = safeRead<number[]>(OWNED_KEY, []);
      const questProgress = safeRead<QuestProgressMap>(PROGRESS_KEY, {});
      const exCounters = safeRead<ExCounterMap>(EX_KEY, {});

      await Promise.all([
        fetch(`${API_BASE_URL}/me/monsters`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ownedMonsters }),
        }),
        fetch(`${API_BASE_URL}/me/quest-progress`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questProgress }),
        }),
        fetch(`${API_BASE_URL}/me/ex-counters`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ exCounters }),
        }),
      ]);
    } catch {
      // Ignore transient network failures
    } finally {
      setSyncing(false);
    }
  }, []);

  /**
   * 從雲端拉取最新資料並覆寫本機快取（以雲端為單一真相來源，避免舊裝置把已歸零/已刪除資料復活）
   */
  const pullFromCloud = useCallback(
    async (userId: string) => {
      setSyncing(true);
      isHydratingRef.current = true;
      try {
        const syncRes = await fetch(`${API_BASE_URL}/me/sync`, {
          credentials: "include",
          cache: "no-store",
        });
        if (!syncRes.ok) return;

        const cloud = (await syncRes.json()) as {
          ownedMonsters: number[];
          questProgress: QuestProgressMap;
          exCounters: ExCounterMap;
        };

        const prevSyncedUser = window.localStorage.getItem(SYNCED_USER_KEY);
        const cloudIsEmpty =
          cloud.ownedMonsters.length === 0 &&
          Object.keys(cloud.questProgress).length === 0 &&
          Object.keys(cloud.exCounters).length === 0;

        // 僅當「首次於此裝置登入」且「雲端完全為空」時，才將離線暫存資料上傳初始化雲端
        if (prevSyncedUser !== userId && cloudIsEmpty) {
          window.localStorage.setItem(SYNCED_USER_KEY, userId);
          isHydratingRef.current = false;
          await pushAllToCloud();
          return;
        }

        // 其他所有情況（含跨裝置重整、歸零重設、刪除紀錄）一律以雲端為準
        window.localStorage.setItem(OWNED_KEY, JSON.stringify(cloud.ownedMonsters));
        window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(cloud.questProgress));
        window.localStorage.setItem(EX_KEY, JSON.stringify(cloud.exCounters));
        window.localStorage.setItem(SYNCED_USER_KEY, userId);

        window.dispatchEvent(new CustomEvent(LOCAL_SYNC_EVENT, { detail: { source: "cloud" } }));
        window.dispatchEvent(
          new CustomEvent(EX_COUNTER_SYNC_EVENT, { detail: { source: "cloud" } }),
        );
      } finally {
        isHydratingRef.current = false;
        setSyncing(false);
      }
    },
    [pushAllToCloud],
  );

  // Initial session check + pull from cloud
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/me`, {
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { user: AuthUser | null };
        if (cancelled) return;
        setUser(data.user);

        if (data.user) {
          await pullFromCloud(data.user.id);
        }
      } catch {
        // Offline or unauthenticated
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void init();
    return () => {
      cancelled = true;
    };
  }, [pullFromCloud]);

  // 切回分頁時自動從雲端拉取最新進度（手機改完切回電腦免手動 F5）
  useEffect(() => {
    if (!user) return;
    const onVisible = () => {
      if (document.visibilityState === "visible" && !timerRef.current) {
        void pullFromCloud(user.id);
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [user, pullFromCloud]);

  // 僅在本機使用者主動操作（source === "local"）時推送至雲端
  useEffect(() => {
    if (!user) return;
    const scheduleSync = (e: Event) => {
      const detail = (e as CustomEvent<{ source?: string }>).detail;
      if (detail?.source !== "local" || isHydratingRef.current) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        void pushAllToCloud();
      }, 300);
    };

    window.addEventListener(LOCAL_SYNC_EVENT, scheduleSync);
    window.addEventListener(EX_COUNTER_SYNC_EVENT, scheduleSync);
    return () => {
      window.removeEventListener(LOCAL_SYNC_EVENT, scheduleSync);
      window.removeEventListener(EX_COUNTER_SYNC_EVENT, scheduleSync);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [user, pushAllToCloud]);

  const loginWithDiscord = useCallback(() => {
    window.location.href = `${API_BASE_URL}/auth/discord`;
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      window.localStorage.removeItem(SYNCED_USER_KEY);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, syncing, loginWithDiscord, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
