"use client";

import { API_BASE_URL } from "@/lib/api";
import {
  EX_COUNTER_SYNC_EVENT,
  type ExCounterData,
  type ExCounterMap,
} from "@/lib/ex-counter-store";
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

  // Initial session check + merge cloud data with localStorage
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/me`, { credentials: "include" });
        if (!res.ok) return;
        const data = (await res.json()) as { user: AuthUser | null };
        if (cancelled) return;
        setUser(data.user);

        if (data.user) {
          setSyncing(true);
          isHydratingRef.current = true;
          try {
            const syncRes = await fetch(`${API_BASE_URL}/me/sync`, { credentials: "include" });
            if (syncRes.ok && !cancelled) {
              const cloud = (await syncRes.json()) as {
                ownedMonsters: number[];
                questProgress: QuestProgressMap;
                exCounters: ExCounterMap;
              };

              // 1. Merge owned monsters (union)
              const localOwned = safeRead<number[]>(OWNED_KEY, []);
              const mergedOwned = [...new Set([...cloud.ownedMonsters, ...localOwned])];
              window.localStorage.setItem(OWNED_KEY, JSON.stringify(mergedOwned));

              // 2. Merge quest progress (OR)
              const localProgress = safeRead<QuestProgressMap>(PROGRESS_KEY, {});
              const mergedProgress: QuestProgressMap = { ...cloud.questProgress };
              for (const [k, v] of Object.entries(localProgress)) {
                const prev = mergedProgress[k] ?? { cleared: false, luckMax: false };
                mergedProgress[k] = {
                  cleared: prev.cleared || v.cleared,
                  luckMax: prev.luckMax || v.luckMax,
                };
              }
              window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(mergedProgress));

              // 3. Merge EX counters (keep entry with higher runs/encounters)
              const localEx = safeRead<ExCounterMap>(EX_KEY, {});
              const mergedEx: ExCounterMap = { ...cloud.exCounters };
              for (const [id, localData] of Object.entries(localEx)) {
                const cloudData = mergedEx[id] as ExCounterData | undefined;
                if (
                  !cloudData ||
                  localData.runs > (cloudData.runs ?? 0) ||
                  localData.encounters > (cloudData.encounters ?? 0)
                ) {
                  mergedEx[id] = localData;
                }
              }
              window.localStorage.setItem(EX_KEY, JSON.stringify(mergedEx));

              window.dispatchEvent(new CustomEvent(LOCAL_SYNC_EVENT));
              window.dispatchEvent(new CustomEvent(EX_COUNTER_SYNC_EVENT));
            }
          } finally {
            isHydratingRef.current = false;
            setSyncing(false);
          }

          // Push merged state back so cloud has any offline changes
          if (!cancelled) {
            void pushAllToCloud();
          }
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
  }, [pushAllToCloud]);

  // Auto-sync whenever user edits Box, Quest Progress, or EX Counter
  useEffect(() => {
    if (!user) return;
    const scheduleSync = () => {
      if (isHydratingRef.current) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        void pushAllToCloud();
      }, 800);
    };

    window.addEventListener(LOCAL_SYNC_EVENT, scheduleSync);
    window.addEventListener(EX_COUNTER_SYNC_EVENT, scheduleSync);
    return () => {
      window.removeEventListener(LOCAL_SYNC_EVENT, scheduleSync);
      window.removeEventListener(EX_COUNTER_SYNC_EVENT, scheduleSync);
      if (timerRef.current) clearTimeout(timerRef.current);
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
