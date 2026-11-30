import type { ExQuestCategory, ExQuestInput } from "@mnst/core";
import { load } from "cheerio";

const EX_HEADINGS: Array<{ jp: string; zh: ExQuestCategory }> = [
  { jp: "破界の星墓のEXクエスト", zh: "破界星墓" },
  { jp: "天魔の孤城のEXクエスト", zh: "天魔的孤城" },
  { jp: "禁忌の獄のEXクエスト", zh: "禁忌之獄" },
  { jp: "超絶/爆絶のEXクエスト", zh: "超絕/爆絕" },
];

function cleanText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function resolveUrl(value: string | null | undefined, baseUrl: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith("javascript:")) return null;
  try {
    return new URL(trimmed, baseUrl).href;
  } catch {
    return null;
  }
}

function extractMonsterNumber(imageUrl: string | null): number | null {
  if (!imageUrl) return null;
  const match = imageUrl.match(/\/(\d+)(?:[_.].*)?\.jpg(?:\?|$)/i);
  if (!match?.[1]) return null;
  const num = Number.parseInt(match[1], 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function parseExQuests(html: string, sourceUrl: string): ExQuestInput[] {
  const $ = load(html);
  const entries: ExQuestInput[] = [];

  for (const heading of EX_HEADINGS) {
    const headingEl = $("h2,h3,h4,h5,h6")
      .filter((_, el) => cleanText($(el).text()) === heading.jp)
      .first();
    if (!headingEl.length) continue;

    let table = headingEl.nextAll("table").first();
    if (!table.length) {
      table = headingEl.nextAll("div").first().find("table").first();
    }
    if (!table.length) continue;

    const seen = new Set<number>();
    let sortOrder = 0;

    table.find("tr").each((_, row) => {
      const firstCell = $(row).find("th,td").first();
      firstCell.find("img").each((_, img) => {
        const src = resolveUrl($(img).attr("data-original") || $(img).attr("src"), sourceUrl);
        const monsterNumber = extractMonsterNumber(src);
        if (monsterNumber && !seen.has(monsterNumber)) {
          seen.add(monsterNumber);
          entries.push({
            monsterNumber,
            category: heading.zh,
            sortOrder: sortOrder++,
          });
        }
      });
    });
  }

  return entries;
}
