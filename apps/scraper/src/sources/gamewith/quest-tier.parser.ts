import type { QuestTierItemInput } from "@mnst/core";
import { load } from "cheerio";

const QUEST_LIST_HEADING = "各クエストの攻略一覧";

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

function normalizeTierLabel(rawLabel: string): string | null {
  const compact = rawLabel.replace(/\s+/g, "");
  if (!compact) return null;
  if (/6.?[〜~].?10/.test(compact)) return "6-10";
  if (/1.?[〜~].?5/.test(compact)) return "1-5";
  const groupMatch = compact.match(/^グループ([A-Z0-9]+)$/i);
  if (groupMatch?.[1]) return `組別${groupMatch[1].toUpperCase()}`;
  if (compact.includes("新階層")) return "新階層";
  return compact;
}

export function parseQuestTierItems(html: string, sourceUrl: string): QuestTierItemInput[] {
  const $ = load(html);
  const heading = $("h2,h3,h4,h5,h6")
    .filter((_, el) => cleanText($(el).text()) === QUEST_LIST_HEADING)
    .first();
  if (!heading.length) {
    throw new Error(`找不到標題：${QUEST_LIST_HEADING}`);
  }

  const container = heading.nextAll("div.monst-tekisei-table2").first();
  if (!container.length) {
    throw new Error("找不到 div.monst-tekisei-table2");
  }

  const table = container.find("table").first();
  if (!table.length) {
    throw new Error("找不到攻略階層表格");
  }

  const byTier = new Map<string, number[]>();
  let currentTier: string | null = null;

  table.find("tr").each((_, row) => {
    const $row = $(row);
    const imgs = $row.find("img");

    if (imgs.length === 0) {
      const firstCellText = cleanText($row.children("th,td").first().text());
      const normalized = normalizeTierLabel(firstCellText);
      if (normalized) {
        currentTier = normalized;
        if (!byTier.has(currentTier)) {
          byTier.set(currentTier, []);
        }
      }
      return;
    }

    if (!currentTier) return;
    const list = byTier.get(currentTier)!;

    imgs.each((_, img) => {
      const src = resolveUrl($(img).attr("data-original") || $(img).attr("src"), sourceUrl);
      const monsterNumber = extractMonsterNumber(src);
      if (monsterNumber !== null && !list.includes(monsterNumber)) {
        list.push(monsterNumber);
      }
    });
  });

  const items: QuestTierItemInput[] = [];
  for (const [tier, numbers] of byTier.entries()) {
    numbers.forEach((monsterNumber, index) => {
      items.push({
        monsterNumber,
        tier,
        slotOrder: index + 1,
      });
    });
  }

  return items;
}
