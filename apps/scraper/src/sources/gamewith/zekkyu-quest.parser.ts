import type { ZekkyuDifficulty, ZekkyuQuestInput } from "@mnst/core";
import { load } from "cheerio";

const SECTION_HEADINGS: Array<[prefix: string, difficulty: ZekkyuDifficulty]> = [
  ["黎絶クエスト一覧", "黎絕"],
  ["轟絶クエスト一覧", "轟絕"],
  ["爆絶クエスト一覧", "爆絕"],
  ["超絶クエスト一覧", "超絕"],
  ["超絶廻クエスト一覧", "超絕・廻"],
];

const NUMERIC_IMG_RE = /\/(\d+)(?:_[a-z]+)?\.(?:jpg|jpeg|png|webp)$/i;
const SUB_LABEL_RE = /【([^】]+)】/;

function resolveUrl(value: string | null | undefined, baseUrl: string): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith("javascript:")) return null;
  try {
    return new URL(trimmed, baseUrl).toString();
  } catch {
    return null;
  }
}

function normalizeSubLabel(raw: string | null): string | null {
  if (!raw) return null;
  const normalized = raw.trim().replaceAll("絶", "絕");
  return normalized || null;
}

export function parseZekkyuQuests(html: string, baseUrl: string): ZekkyuQuestInput[] {
  const $ = load(html);
  const results: ZekkyuQuestInput[] = [];
  const seenUrls = new Set<string>();

  $("h2").each((_, h2) => {
    const headingText = $(h2).text().replace(/\s+/g, " ").trim();
    const matched = SECTION_HEADINGS.find(([prefix]) => headingText.startsWith(prefix));
    if (!matched) return;

    const [, difficulty] = matched;
    const tableContainer = $(h2).nextAll("div.monst-tekisei-table").first();
    if (!tableContainer.length) return;

    let sortOrder = 0;

    tableContainer.find("td").each((__, td) => {
      const anchor = $(td).find("a[href]").first();
      if (!anchor.length) return;

      const guideUrl = resolveUrl(anchor.attr("href"), baseUrl);
      if (!guideUrl || seenUrls.has(guideUrl)) return;

      const imgEl = anchor.find("img").first();
      const rawImgSrc = imgEl.attr("data-original") || imgEl.attr("src") || null;
      const sourceImageUrl =
        rawImgSrc && !rawImgSrc.includes("transparent1px") ? resolveUrl(rawImgSrc, baseUrl) : null;

      // Remove <noscript> text before reading visible anchor text
      const anchorClone = anchor.clone();
      anchorClone.find("noscript").remove();
      const visibleText = anchorClone.text().replace(/\s+/g, " ").trim();

      const subMatch = visibleText.match(SUB_LABEL_RE);
      const subLabel = normalizeSubLabel(subMatch?.[1] ?? null);

      const altName = (imgEl.attr("alt") || "").trim();
      const cleanedVisibleName = visibleText.replace(SUB_LABEL_RE, "").trim();
      const questName = altName || cleanedVisibleName;
      if (!questName) return;

      const numMatch = sourceImageUrl?.match(NUMERIC_IMG_RE);
      const monsterNumber = numMatch ? Number.parseInt(numMatch[1]!, 10) : null;

      seenUrls.add(guideUrl);
      sortOrder += 1;

      results.push({
        difficulty,
        questName,
        subLabel,
        guideUrl,
        monsterNumber: Number.isFinite(monsterNumber) ? monsterNumber : null,
        sourceImageUrl,
        sortOrder,
      });
    });
  });

  return results;
}
