import { type QuestScheduleInput, formatJstIso, inferYearForMonth } from "@mnst/core";
import { load } from "cheerio";

const SCHEDULE_HEADING = "絶級クエストの降臨スケジュール";
const PERIOD_RE =
  /^(\d{1,2})\/(\d{1,2})\([^)]*\)(\d{1,2}):(\d{2})〜(\d{1,2})\/(\d{1,2})\([^)]*\)(\d{1,2}):(\d{2})$/;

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

export function parseSchedulePeriod(
  label: string,
  now = new Date(),
): { startAt: string; endAt: string } {
  const normalized = cleanText(label);
  const match = normalized.match(PERIOD_RE);
  if (!match) {
    throw new Error(`無法解析降臨時間區間：${label}`);
  }

  const referenceYear = now.getUTCFullYear();
  const referenceMonth = now.getUTCMonth() + 1;

  const sm = Number(match[1]);
  const sd = Number(match[2]);
  const sh = Number(match[3]);
  const smin = Number(match[4]);
  const em = Number(match[5]);
  const ed = Number(match[6]);
  const eh = Number(match[7]);
  const emin = Number(match[8]);

  const sy = inferYearForMonth(sm, referenceMonth, referenceYear);
  const ey = inferYearForMonth(em, referenceMonth, referenceYear);

  return {
    startAt: formatJstIso(sy, sm, sd, sh, smin),
    endAt: formatJstIso(ey, em, ed, eh, emin),
  };
}

function extractQuestMonsterNumber(url: string | null): number | null {
  if (!url) return null;
  const match = url.match(/\/(\d+)\.jpg(?:\?|$)/i);
  if (!match?.[1]) return null;
  const num = Number.parseInt(match[1], 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}

export function parseGameWithSchedule(
  html: string,
  sourceUrl: string,
  now = new Date(),
): QuestScheduleInput[] {
  const $ = load(html);
  const heading = $("h3")
    .filter((_, el) => cleanText($(el).text()) === SCHEDULE_HEADING)
    .first();
  if (!heading.length) {
    throw new Error(`找不到標題：${SCHEDULE_HEADING}`);
  }

  const tables: Array<ReturnType<typeof $>> = [];
  const firstTable = heading.nextAll("div.monst-tekisei-table").first().find("table").first();
  if (!firstTable.length) {
    throw new Error(`找不到「${SCHEDULE_HEADING}」底下第一個表格`);
  }
  tables.push(firstTable);

  heading
    .nextAll("div.js-accordion-area.accordion-area")
    .first()
    .find("div.monst-tekisei-table table")
    .each((_, table) => {
      tables.push($(table));
    });

  const entries: QuestScheduleInput[] = [];

  for (const table of tables) {
    let currentPeriod: { startAt: string; endAt: string } | null = null;

    table.find("tr").each((_, row) => {
      const $row = $(row);
      const cells = $row.children("th,td").toArray();
      if (cells.length === 1 && $(cells[0]!).is("th")) {
        currentPeriod = parseSchedulePeriod(cleanText($(cells[0]!).text()), now);
        return;
      }

      if (!currentPeriod) return;

      for (const cell of cells) {
        const $cell = $(cell);
        if (!$cell.is("td")) continue;

        const img = $cell.find("img").first();
        const sourceImageUrl = resolveUrl(img.attr("data-original") || img.attr("src"), sourceUrl);
        const monsterNumber = extractQuestMonsterNumber(sourceImageUrl);
        if (!monsterNumber) continue;

        const links = $cell.find("a[href]").toArray();
        const questLink = links[0] ? $(links[0]) : null;
        const difficultyLink = links
          .map((link) => $(link))
          .find((link) => /の?攻略$/.test(link.text().trim()));

        entries.push({
          monsterNumber,
          startAt: currentPeriod.startAt,
          endAt: currentPeriod.endAt,
          difficulty: difficultyLink
            ? cleanText(difficultyLink.text()).replace(/の?攻略$/, "")
            : "",
          questName: questLink ? cleanText(questLink.text()) || null : null,
          questUrl: questLink ? resolveUrl(questLink.attr("href"), sourceUrl) : null,
          sourceImageUrl,
        });
      }
    });
  }

  return entries;
}
