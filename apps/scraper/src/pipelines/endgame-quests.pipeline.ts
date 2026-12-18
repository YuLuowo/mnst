import { endgameQuests, inArray, monsters, notInArray, sql } from "@mnst/db";
import { load } from "cheerio";
import { fetchText } from "../core/http.js";
import { type ScraperPipeline, logInfo } from "../core/pipeline.js";

const NUMERIC_IMG_RE = /\/(\d+)(?:_[a-z]+)?\.(?:jpg|jpeg|png|webp)$/i;

interface ParsedEndgameStage {
  series: string;
  subGroup: string;
  stageName: string;
  guideUrl: string;
  monsterNumber: number | null;
  sourceImageUrl: string | null;
  sortOrder: number;
}

const HUB_CONFIGS: Array<{
  series: string;
  url: string;
  matchStageText: RegExp;
  classifySubGroup: (heading: string, stageName: string, tableIndex: number) => string;
}> = [
  {
    series: "天魔的孤城",
    url: "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/351632",
    matchStageText: /の間|の園|アーキレット|EX/i,
    classifySubGroup: (h, name) =>
      name.includes("園") || h.includes("空中庭園") ? "空中庭園" : "試煉之間",
  },
  {
    series: "禁忌之獄",
    url: "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/105857",
    matchStageText: /獄|深淵|刹那|那由他|阿頼耶|無量大数|涅槃寂静|不可思議/,
    classifySubGroup: (h, name) => {
      if (h.includes("深淵") || name.includes("深淵")) return "深淵";
      if (h.includes("裏") || name.includes("裏")) return "裏階層";
      return "表階層";
    },
  },
  {
    series: "未開的幻洞",
    url: "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/571590",
    matchStageText: /^【\d+】$|拠点|幻洞/,
    classifySubGroup: (h) => (h.includes("最新") ? "最新據點" : "據點"),
  },
  {
    series: "未開的砂宮",
    url: "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/465418",
    matchStageText: /^【\d+】$|拠点|砂宮/,
    classifySubGroup: () => "據點",
  },
  {
    series: "霸者之塔",
    url: "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/15540",
    matchStageText: /^\d+階|^2\d|^3\d|^40階/,
    classifySubGroup: () => "階層攻略",
  },
];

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

export function parseEndgameHubPage(
  html: string,
  config: (typeof HUB_CONFIGS)[number],
  seenUrls: Set<string>,
): ParsedEndgameStage[] {
  const $ = load(html);
  const stages: ParsedEndgameStage[] = [];
  const subOrder = new Map<string, number>();

  // Only inspect tables inside main article body, skip sidebar navigation menus
  $(".article-body table, #article-body table, table").each((tableIdx, table) => {
    const cls = $(table).attr("class") || "";
    if (
      cls.includes("tips-vertical-menu") ||
      $(table).closest(".tips-vertical-menu_table").length
    ) {
      return;
    }

    const heading =
      $(table).closest("div").prevAll("h2, h3").first().text().replace(/\s+/g, " ").trim() || "";
    if (heading.includes("報酬") || heading.includes("関連記事") || heading.includes("ガチャ")) {
      return;
    }

    const anchors = $(table).find('a[href*="/article/show/"]');
    if (anchors.length < 3 || anchors.length > 60) return;

    // Require majority of links in this table to have an image or match stage text
    let matchedCount = 0;
    anchors.each((_, a) => {
      const clone = $(a).clone();
      clone.find("noscript").remove();
      const txt = clone.text().replace(/\s+/g, " ").trim();
      if (config.matchStageText.test(txt)) matchedCount++;
    });
    if (matchedCount < Math.min(3, Math.ceil(anchors.length * 0.4))) return;

    anchors.each((_, a) => {
      const guideUrl = resolveUrl($(a).attr("href"), config.url);
      if (!guideUrl || seenUrls.has(guideUrl)) return;

      const clone = $(a).clone();
      clone.find("noscript").remove();
      const stageName = clone.text().replace(/\s+/g, " ").trim();
      if (!stageName || !config.matchStageText.test(stageName)) return;

      const imgEl = $(a).find("img").first();
      const sourceImageUrl = resolveUrl(
        imgEl.attr("data-original") || imgEl.attr("src"),
        config.url,
      );
      const numMatch = sourceImageUrl?.match(NUMERIC_IMG_RE);
      const monsterNumber = numMatch?.[1] ? Number.parseInt(numMatch[1], 10) : null;

      const subGroup = config.classifySubGroup(heading, stageName, tableIdx);
      const nextOrder = (subOrder.get(subGroup) ?? 0) + 1;
      subOrder.set(subGroup, nextOrder);

      const formattedName = /^【(\d+)】$/.test(stageName)
        ? stageName.replace(/^【(\d+)】$/, "據點 $1")
        : stageName
            .replaceAll("絶", "絕")
            .replaceAll("拠点", "據點 ")
            .replaceAll("の間", " 之間")
            .replaceAll("の園", " 之園")
            .replace(/\s+/g, " ")
            .trim();

      seenUrls.add(guideUrl);
      stages.push({
        series: config.series,
        subGroup,
        stageName: formattedName,
        guideUrl,
        monsterNumber,
        sourceImageUrl,
        sortOrder: nextOrder,
      });
    });
  });

  return stages;
}

export const endgameQuestsPipeline: ScraperPipeline = {
  name: "endgame-quests",
  async run(ctx) {
    const all: ParsedEndgameStage[] = [];
    const seenUrls = new Set<string>();

    for (const cfg of HUB_CONFIGS) {
      try {
        const html = await fetchText(cfg.url, { referer: cfg.url });
        const parsed = parseEndgameHubPage(html, cfg, seenUrls);
        logInfo("endgame-quests", `${cfg.series}：解析 ${parsed.length} 個關卡`);
        all.push(...parsed);
      } catch (err) {
        console.error(
          `[endgame-quests] ${cfg.series} 抓取失敗:`,
          err instanceof Error ? err.message : err,
        );
      }
    }

    if (ctx.dryRun || !ctx.db || all.length === 0) {
      return { fetchedCount: all.length, upsertedCount: 0, skippedCount: all.length };
    }

    const candidateNums = [
      ...new Set(
        all
          .map((s) => s.monsterNumber)
          .filter((n): n is number => n !== null)
          .flatMap((n) => [n, n + 1]),
      ),
    ];
    const existingSet = new Set<number>();
    if (candidateNums.length > 0) {
      const rows = await ctx.db
        .select({ number: monsters.number })
        .from(monsters)
        .where(inArray(monsters.number, candidateNums));
      for (const r of rows) existingSet.add(r.number);
    }

    const now = new Date();
    const dbRows = all.map((s) => {
      let resolved: number | null = null;
      if (s.monsterNumber !== null) {
        if (existingSet.has(s.monsterNumber)) resolved = s.monsterNumber;
        else if (existingSet.has(s.monsterNumber + 1)) resolved = s.monsterNumber + 1;
      }
      return {
        series: s.series,
        subGroup: s.subGroup,
        stageName: s.stageName,
        guideUrl: s.guideUrl,
        monsterNumber: resolved,
        sourceImageUrl: s.sourceImageUrl,
        sortOrder: s.sortOrder,
        isActive: true,
        updatedAt: now,
      };
    });

    await ctx.db
      .insert(endgameQuests)
      .values(dbRows)
      .onConflictDoUpdate({
        target: endgameQuests.guideUrl,
        set: {
          series: sql`excluded.series`,
          subGroup: sql`excluded.sub_group`,
          stageName: sql`excluded.stage_name`,
          monsterNumber: sql`excluded.monster_number`,
          sourceImageUrl: sql`excluded.source_image_url`,
          sortOrder: sql`excluded.sort_order`,
          isActive: true,
          updatedAt: sql`excluded.updated_at`,
        },
      });

    const activeUrls = dbRows.map((r) => r.guideUrl);
    await ctx.db
      .update(endgameQuests)
      .set({ isActive: false, updatedAt: now })
      .where(notInArray(endgameQuests.guideUrl, activeUrls));

    return {
      fetchedCount: all.length,
      upsertedCount: dbRows.length,
      skippedCount: 0,
    };
  },
};
