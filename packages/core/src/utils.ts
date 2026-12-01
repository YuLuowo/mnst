import { createHash } from "node:crypto";
import { ABILITY_KEYWORD_MAP, MONSTER_STRIKE_GLOSSARY } from "./constants.js";

export function computeContentHash(payload: Record<string, unknown>): string {
  const sortedKeys = Object.keys(payload).sort();
  const normalized: Record<string, unknown> = {};
  for (const key of sortedKeys) {
    normalized[key] = payload[key];
  }
  return createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
}

export function buildQuestKey(
  monsterNumber: number,
  startAtIso: string,
  endAtIso: string,
  difficulty: string,
): string {
  const startMs = new Date(startAtIso).getTime();
  const endMs = new Date(endAtIso).getTime();
  return `${monsterNumber}:${startMs}:${endMs}:${difficulty}`;
}

export function extractAbilities(passives: string[]): string[] {
  const matched = new Set<string>();
  for (const skill of passives) {
    for (const [keyword, ability] of Object.entries(ABILITY_KEYWORD_MAP)) {
      if (skill.includes(keyword)) {
        matched.add(ability);
      }
    }
  }
  return [...matched];
}

export function normalizeTerminology(text: string): string {
  let result = text;
  for (const [pattern, replacement] of MONSTER_STRIKE_GLOSSARY) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

export function normalizeElement(element: string | null): string | null {
  if (!element) return null;
  const trimmed = element.trim();
  if (trimmed === "暗" || trimmed === "暗属性" || trimmed === "闇屬性") return "闇";
  if (trimmed.endsWith("属性") || trimmed.endsWith("屬性")) {
    return trimmed.slice(0, 1) === "暗" ? "闇" : trimmed.slice(0, 1);
  }
  return trimmed;
}

export function inferYearForMonth(
  month: number,
  referenceMonth: number,
  referenceYear: number,
): number {
  const diff = month - referenceMonth;
  if (diff > 6) return referenceYear - 1;
  if (diff < -6) return referenceYear + 1;
  return referenceYear;
}

export function formatJstIso(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): string {
  const pad = (v: number) => String(v).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00+09:00`;
}

/**
 * 台版降臨時間與日版牆上鐘點相同（例如 19:00〜21:00 對應台灣時間 19:00〜21:00 UTC+8），
 * 相當於在原本 JST 轉換結果上 +1 小時。
 */
export function formatTwIso(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): string {
  const pad = (v: number) => String(v).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00+08:00`;
}
