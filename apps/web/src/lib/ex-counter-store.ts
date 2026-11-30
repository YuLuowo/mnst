"use client";

import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "mnst:ex-counter:v1";
const SETTINGS_KEY = "mnst:ex-counter-settings:v1";
export const EX_COUNTER_SYNC_EVENT = "mnst:ex-counter-updated";

export interface ExEncounterRecord {
  id: string;
  timestamp: string;
  streakBefore: number;
  drops: number;
  treasure: boolean;
  luckyResult: boolean;
  defeated: boolean;
}

export interface ExCounterData {
  customName?: string;
  runs: number;
  currentStreak: number;
  encounters: number;
  luck: number;
  defeats: number;
  treasureCount: number;
  luckyResultCount: number;
  minStreak: number | null;
  maxStreak: number | null;
  history: ExEncounterRecord[];
  updatedAt?: string;
}

export interface ExCounterSettings {
  /** 連續出現時是否計為 0 場（記錄出現時自動 +1 總場數） */
  zeroStreakMode: boolean;
}

export type ExCounterMap = Record<string, ExCounterData>;

export function createEmptyExCounter(): ExCounterData {
  return {
    runs: 0,
    currentStreak: 0,
    encounters: 0,
    luck: 0,
    defeats: 0,
    treasureCount: 0,
    luckyResultCount: 0,
    minStreak: null,
    maxStreak: null,
    history: [],
    updatedAt: new Date().toISOString(),
  };
}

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
    if (key === STORAGE_KEY) {
      window.dispatchEvent(new CustomEvent(EX_COUNTER_SYNC_EVENT, { detail: { source: "local" } }));
    }
  } catch {
    // ignore quota errors
  }
}

export function useExCounters() {
  const [counters, setCounters] = useState<ExCounterMap>({});
  const [settings, setSettings] = useState<ExCounterSettings>({ zeroStreakMode: false });

  useEffect(() => {
    const reload = () => {
      setCounters(readJson<ExCounterMap>(STORAGE_KEY, {}));
      setSettings(readJson<ExCounterSettings>(SETTINGS_KEY, { zeroStreakMode: false }));
    };
    reload();
    window.addEventListener(EX_COUNTER_SYNC_EVENT, reload);
    return () => window.removeEventListener(EX_COUNTER_SYNC_EVENT, reload);
  }, []);

  const updateCounter = useCallback(
    (id: string, updater: (prev: ExCounterData) => ExCounterData) => {
      const currentMap = readJson<ExCounterMap>(STORAGE_KEY, {});
      const current = currentMap[id] ?? createEmptyExCounter();
      const updated: ExCounterData = {
        ...updater(current),
        updatedAt: new Date().toISOString(),
      };
      const nextMap: ExCounterMap = { ...currentMap, [id]: updated };
      setCounters(nextMap);
      writeJson(STORAGE_KEY, nextMap);
    },
    [],
  );

  const incrementRun = useCallback(
    (id: string) => {
      updateCounter(id, (c) => ({
        ...c,
        runs: c.runs + 1,
        currentStreak: c.currentStreak + 1,
      }));
    },
    [updateCounter],
  );

  const decrementRun = useCallback(
    (id: string) => {
      updateCounter(id, (c) => ({
        ...c,
        runs: Math.max(0, c.runs - 1),
        currentStreak: Math.max(0, c.currentStreak - 1),
      }));
    },
    [updateCounter],
  );

  const recordEncounter = useCallback(
    (id: string, payload: { drops: number; treasure: boolean; luckyResult: boolean }) => {
      updateCounter(id, (c) => {
        const defeated = payload.drops === 0;
        const streakBefore = c.currentStreak;
        const nextRuns = settings.zeroStreakMode ? c.runs + 1 : Math.max(c.runs, c.encounters + 1);
        const record: ExEncounterRecord = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toISOString(),
          streakBefore,
          drops: payload.drops,
          treasure: defeated ? false : payload.treasure,
          luckyResult: defeated ? false : payload.luckyResult,
          defeated,
        };

        const nextMin = c.minStreak === null ? streakBefore : Math.min(c.minStreak, streakBefore);
        const nextMax = c.maxStreak === null ? streakBefore : Math.max(c.maxStreak, streakBefore);

        return {
          ...c,
          runs: nextRuns,
          currentStreak: 0,
          encounters: c.encounters + 1,
          luck: c.luck + payload.drops,
          defeats: c.defeats + (defeated ? 1 : 0),
          treasureCount: c.treasureCount + (!defeated && payload.treasure ? 1 : 0),
          luckyResultCount: c.luckyResultCount + (!defeated && payload.luckyResult ? 1 : 0),
          minStreak: nextMin,
          maxStreak: nextMax,
          history: [...c.history, record],
        };
      });
    },
    [updateCounter, settings.zeroStreakMode],
  );

  const removeHistoryRecord = useCallback(
    (id: string, recordId: string) => {
      updateCounter(id, (c) => {
        const target = c.history.find((h) => h.id === recordId);
        if (!target) return c;
        const nextHistory = c.history.filter((h) => h.id !== recordId);
        const streaks = nextHistory.map((h) => h.streakBefore);
        return {
          ...c,
          encounters: Math.max(0, c.encounters - 1),
          luck: Math.max(0, c.luck - target.drops),
          defeats: Math.max(0, c.defeats - (target.defeated ? 1 : 0)),
          treasureCount: Math.max(0, c.treasureCount - (target.treasure ? 1 : 0)),
          luckyResultCount: Math.max(0, c.luckyResultCount - (target.luckyResult ? 1 : 0)),
          minStreak: streaks.length > 0 ? Math.min(...streaks) : null,
          maxStreak: streaks.length > 0 ? Math.max(...streaks) : null,
          history: nextHistory,
        };
      });
    },
    [updateCounter],
  );

  const setManualCounter = useCallback(
    (id: string, data: ExCounterData) => {
      updateCounter(id, () => data);
    },
    [updateCounter],
  );

  const resetCounter = useCallback(
    (id: string) => {
      updateCounter(id, (prev) => ({
        ...createEmptyExCounter(),
        customName: prev.customName,
      }));
    },
    [updateCounter],
  );

  const toggleZeroStreakMode = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, zeroStreakMode: !prev.zeroStreakMode };
      writeJson(SETTINGS_KEY, next);
      return next;
    });
  }, []);

  return {
    counters,
    settings,
    incrementRun,
    decrementRun,
    recordEncounter,
    removeHistoryRecord,
    setManualCounter,
    resetCounter,
    toggleZeroStreakMode,
  };
}
