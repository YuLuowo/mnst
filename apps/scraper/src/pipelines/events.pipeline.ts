import { gameEvents, notInArray, sql } from "@mnst/db";
import { load } from "cheerio";
import { toTraditional } from "../core/converter.js";
import { fetchText } from "../core/http.js";
import { type ScraperPipeline, logInfo } from "../core/pipeline.js";

const BILI_EVENT_DATA_URL =
  "https://wiki.biligame.com/gwdz/index.php?title=Widget:%E6%B4%BB%E5%8A%A8%E6%95%B0%E6%8D%AE&action=raw";
const BILI_BASE = "https://wiki.biligame.com/gwdz/";
const GW_COLLAB_URL = "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/21562";

const BILI_CATEGORY_MAP: Record<string, string> = {
  event: "活動",
  gacha: "限定",
  collab: "聯動",
  xilie: "系列",
  jiejin: "解禁",
  quest: "降臨",
  shouhu: "守護獸",
  lunhuan: "輪換",
  maint: "維護",
  other: "其他",
};

interface ParsedEvent {
  eventKey: string;
  source: "biligame" | "gamewith";
  category: string;
  title: string;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  periodLabel: string | null;
  year: number | null;
  bannerUrl: string | null;
  linkUrl: string | null;
  sortOrder: number;
}

function resolveUrl(value: string | null | undefined, base: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith("javascript:") || trimmed.includes("transparent1px")) {
    return null;
  }
  try {
    return new URL(trimmed, base).toString();
  } catch {
    return null;
  }
}

export function parseBiliCalendarJson(rawText: string): ParsedEvent[] {
  const sanitized = rawText.replace(/<!--[\s\S]*?-->/g, "").replace(/,\s*([}\]])/g, "$1");
  const json = JSON.parse(sanitized) as {
    events?: Array<{
      start?: string;
      end?: string;
      time?: string;
      endTime?: string;
      type?: string;
      title?: string;
      desc?: string;
      wiki?: string;
      questNote?: string;
    }>;
  };

  const results: ParsedEvent[] = [];
  const seen = new Set<string>();
  const list = json.events ?? [];

  for (let i = 0; i < list.length; i++) {
    const ev = list[i];
    if (!ev?.title) continue;
    const title = toTraditional(ev.title.trim());
    const startDate = ev.start?.trim() || null;
    const endDate = ev.end?.trim() || null;
    const key = `bwiki:${title}:${startDate ?? i}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const category = BILI_CATEGORY_MAP[ev.type ?? ""] ?? "其他";
    const startLabel = startDate ? `${startDate}${ev.time ? ` ${ev.time}` : ""}` : "";
    const endLabel = endDate ? `${endDate}${ev.endTime ? ` ${ev.endTime}` : ""}` : "";
    const periodLabel =
      startLabel && endLabel ? `${startLabel} ~ ${endLabel}` : startLabel || endLabel || null;
    const yearMatch = startDate?.match(/^(\d{4})/);
    const year = yearMatch?.[1] ? Number.parseInt(yearMatch[1], 10) : null;
    const descParts = [ev.questNote, ev.desc]
      .filter((s): s is string => Boolean(s?.trim()))
      .map((s) => toTraditional(s.trim()));
    const linkUrl = ev.wiki?.trim() ? `${BILI_BASE}${encodeURIComponent(ev.wiki.trim())}` : null;

    results.push({
      eventKey: key,
      source: "biligame",
      category,
      title,
      description: descParts.length > 0 ? descParts.join("｜") : null,
      startDate,
      endDate,
      periodLabel,
      year,
      bannerUrl: null,
      linkUrl,
      sortOrder: i + 1,
    });
  }

  return results;
}

export function parseGameWithCollabs(html: string, baseUrl: string): ParsedEvent[] {
  const $ = load(html);
  const results: ParsedEvent[] = [];
  const seen = new Set<string>();
  let order = 0;

  $("table").each((_, table) => {
    const headers = $(table)
      .find("th")
      .map((__, th) => $(th).text().replace(/\s+/g, " ").trim())
      .get();
    if (!headers.includes("コラボタイトル")) return;

    const headingText = $(table).closest("div").prevAll("h2, h3").first().text().trim();
    const headingYearMatch = headingText.match(/(20\d{2})年/);
    const headingYear = headingYearMatch?.[1] ? Number.parseInt(headingYearMatch[1], 10) : null;

    $(table)
      .find("tr")
      .slice(1)
      .each((__, tr) => {
        const tds = $(tr).find("td");
        if (tds.length < 2) return;

        const titleCell = tds.eq(0);
        const dateCell = tds.eq(1);
        const anchor = titleCell.find("a[href]").first();
        const linkUrl = resolveUrl(anchor.attr("href"), baseUrl);

        const imgEl = titleCell.find("img").first();
        const bannerUrl = resolveUrl(imgEl.attr("data-original") || imgEl.attr("src"), baseUrl);

        const titleClone = (anchor.length ? anchor : titleCell).clone();
        titleClone.find("noscript").remove();
        const rawTitle = titleClone.text().replace(/\s+/g, " ").trim();
        const periodLabel = dateCell.text().replace(/\s+/g, " ").trim() || null;
        if (!rawTitle) return;

        const periodYearMatch = periodLabel?.match(/(20\d{2})年/);
        const year = periodYearMatch?.[1] ? Number.parseInt(periodYearMatch[1], 10) : headingYear;

        const key = linkUrl
          ? `gw-collab:${linkUrl}`
          : `gw-collab:${rawTitle}:${periodLabel ?? order}`;
        if (seen.has(key)) return;
        seen.add(key);

        order++;
        results.push({
          eventKey: key,
          source: "gamewith",
          category: "聯動",
          title: rawTitle,
          description: null,
          startDate: null,
          endDate: null,
          periodLabel,
          year,
          bannerUrl,
          linkUrl,
          sortOrder: order,
        });
      });
  });

  return results;
}

export const eventsPipeline: ScraperPipeline = {
  name: "events",
  async run(ctx) {
    const [biliRaw, gwHtml] = await Promise.all([
      fetchText(BILI_EVENT_DATA_URL, { referer: BILI_BASE }).catch((err) => {
        console.error(
          "[events] BiliWiki 活動日曆抓取失敗:",
          err instanceof Error ? err.message : err,
        );
        return "";
      }),
      fetchText(GW_COLLAB_URL, { referer: GW_COLLAB_URL }).catch((err) => {
        console.error(
          "[events] GameWith 聯動一覽抓取失敗:",
          err instanceof Error ? err.message : err,
        );
        return "";
      }),
    ]);

    const biliEvents = biliRaw ? parseBiliCalendarJson(biliRaw) : [];
    const gwCollabs = gwHtml ? parseGameWithCollabs(gwHtml, GW_COLLAB_URL) : [];
    const all = [...biliEvents, ...gwCollabs];

    logInfo(
      "events",
      `解析完成：BiliWiki 活動 ${biliEvents.length} 筆、GameWith 歷代聯動 ${gwCollabs.length} 筆（合計 ${all.length} 筆）`,
    );

    if (ctx.dryRun || !ctx.db || all.length === 0) {
      return {
        fetchedCount: all.length,
        upsertedCount: 0,
        skippedCount: all.length,
        metadata: { biliCount: biliEvents.length, gwCollabCount: gwCollabs.length },
      };
    }

    const now = new Date();
    const rows = all.map((e) => ({
      ...e,
      isActive: true,
      updatedAt: now,
    }));

    await ctx.db
      .insert(gameEvents)
      .values(rows)
      .onConflictDoUpdate({
        target: gameEvents.eventKey,
        set: {
          category: sql`excluded.category`,
          title: sql`excluded.title`,
          description: sql`excluded.description`,
          startDate: sql`excluded.start_date`,
          endDate: sql`excluded.end_date`,
          periodLabel: sql`excluded.period_label`,
          year: sql`excluded.year`,
          bannerUrl: sql`excluded.banner_url`,
          linkUrl: sql`excluded.link_url`,
          sortOrder: sql`excluded.sort_order`,
          isActive: true,
          updatedAt: sql`excluded.updated_at`,
        },
      });

    const activeKeys = rows.map((r) => r.eventKey);
    await ctx.db
      .update(gameEvents)
      .set({ isActive: false, updatedAt: now })
      .where(notInArray(gameEvents.eventKey, activeKeys));

    return {
      fetchedCount: all.length,
      upsertedCount: rows.length,
      skippedCount: 0,
      metadata: { biliCount: biliEvents.length, gwCollabCount: gwCollabs.length },
    };
  },
};
