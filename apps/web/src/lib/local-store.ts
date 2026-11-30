"use client";

import { useCallback, useEffect, useState } from "react";

const OWNED_KEY = "mnst:owned-monsters:v1";
const PROGRESS_KEY = "mnst:quest-progress:v1";
const SYNC_EVENT = "mnst:local-store-updated";

export interface QuestProgressState {
  cleared: boolean;
  luckMax: boolean;
}

export type QuestProgressMap = Record<string, QuestProgressState>;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { key, source: "local" } }));
  } catch {
    // Ignore storage quota errors
  }
}

export function useOwnedMonsters() {
  const [owned, setOwned] = useState<number[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const reload = useCallback(() => {
    const list = readJson<number[]>(OWNED_KEY, []);
    setOwned(Array.isArray(list) ? list.filter((n) => Number.isFinite(n)) : []);
    setHydrated(true);
  }, []);

  useEffect(() => {
    reload();
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<{ key?: string }>).detail;
      if (!detail?.key || detail.key === OWNED_KEY) reload();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === OWNED_KEY) reload();
    };
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener("storage", onStorage);
    };
  }, [reload]);

  const toggleOwned = useCallback((monsterNumber: number) => {
    const current = readJson<number[]>(OWNED_KEY, []);
    const exists = current.includes(monsterNumber);
    const next = exists ? current.filter((n) => n !== monsterNumber) : [monsterNumber, ...current];
    writeJson(OWNED_KEY, next);
    setOwned(next);
  }, []);

  const clearOwned = useCallback(() => {
    writeJson(OWNED_KEY, []);
    setOwned([]);
  }, []);

  return {
    owned,
    ownedSet: new Set(owned),
    hydrated,
    toggleOwned,
    clearOwned,
  };
}

export function useQuestProgress() {
  const [progress, setProgress] = useState<QuestProgressMap>({});
  const [hydrated, setHydrated] = useState(false);

  const reload = useCallback(() => {
    setProgress(readJson<QuestProgressMap>(PROGRESS_KEY, {}));
    setHydrated(true);
  }, []);

  useEffect(() => {
    reload();
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<{ key?: string }>).detail;
      if (!detail?.key || detail.key === PROGRESS_KEY) reload();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === PROGRESS_KEY) reload();
    };
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener("storage", onStorage);
    };
  }, [reload]);

  const toggleQuestStatus = useCallback((key: string, field: "cleared" | "luckMax") => {
    const current = readJson<QuestProgressMap>(PROGRESS_KEY, {});
    const entry = current[key] ?? { cleared: false, luckMax: false };
    const nextValue = !entry[field];
    const nextEntry: QuestProgressState = {
      cleared:
        field === "luckMax" && nextValue ? true : field === "cleared" ? nextValue : entry.cleared,
      luckMax:
        field === "cleared" && !nextValue ? false : field === "luckMax" ? nextValue : entry.luckMax,
    };
    const next = { ...current, [key]: nextEntry };
    writeJson(PROGRESS_KEY, next);
    setProgress(next);
  }, []);

  const resetProgress = useCallback(() => {
    writeJson(PROGRESS_KEY, {});
    setProgress({});
  }, []);

  return {
    progress,
    hydrated,
    toggleQuestStatus,
    resetProgress,
  };
}
