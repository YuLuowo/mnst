import { desc, eq, monsters } from "@mnst/db";
import { fetchText, mapWithConcurrency } from "../core/http.js";
import { type ScraperPipeline, logInfo } from "../core/pipeline.js";
import {
  type ParsedMonsterDetail,
  parseBiliMonsterDetailWikitext,
} from "../sources/biligame/monster-detail.parser.js";

const BILI_API = "https://wiki.biligame.com/gwdz/api.php";
const BILI_REFERER = "https://wiki.biligame.com/gwdz/";

function extractWikiTitle(sourceUrl: string | null): string | null {
  if (!sourceUrl) return null;
  try {
    const u = new URL(sourceUrl);
    if (!u.hostname.includes("wiki.biligame.com")) return null;
    const match = u.pathname.match(/\/gwdz\/(.+)$/);
    if (!match?.[1]) return null;
    const title = decodeURIComponent(match[1]).replaceAll("_", " ").trim();
    if (!title || title.startsWith("index.php") || title.includes("action=edit")) return null;
    return title;
  } catch {
    return null;
  }
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWikitextBatch(titles: string[]): Promise<Map<string, string>> {
  const sp = new URLSearchParams({
    action: "query",
    titles: titles.join("|"),
    prop: "revisions",
    rvprop: "content",
    redirects: "1",
    format: "json",
    formatversion: "2",
  });
  const raw = await fetchText(`${BILI_API}?${sp.toString()}`, {
    referer: BILI_REFERER,
    maxRetries: 3,
  });
  const json = JSON.parse(raw) as {
    query?: {
      pages?: Array<{
        title?: string;
        missing?: boolean;
        revisions?: Array<{ content?: string }>;
      }>;
    };
  };

  const out = new Map<string, string>();
  for (const page of json.query?.pages ?? []) {
    if (page.missing || !page.title) continue;
    const content = page.revisions?.[0]?.content;
    if (content) out.set(page.title, content);
  }
  return out;
}

async function fetchArtworkUrlsBatch(numbers: number[]): Promise<Map<number, string>> {
  const titles = numbers.map((n) => `文件:${n}.png`);
  const sp = new URLSearchParams({
    action: "query",
    titles: titles.join("|"),
    prop: "imageinfo",
    iiprop: "url",
    format: "json",
    formatversion: "2",
  });
  const raw = await fetchText(`${BILI_API}?${sp.toString()}`, {
    referer: BILI_REFERER,
    maxRetries: 3,
  });
  const json = JSON.parse(raw) as {
    query?: {
      pages?: Array<{
        title?: string;
        missing?: boolean;
        imageinfo?: Array<{ url?: string }>;
      }>;
    };
  };

  const out = new Map<number, string>();
  for (const page of json.query?.pages ?? []) {
    if (page.missing || !page.title) continue;
    const m = page.title.match(/(\d+)\.png$/i);
    const url = page.imageinfo?.[0]?.url;
    if (m?.[1] && url) {
      out.set(Number.parseInt(m[1], 10), url);
    }
  }
  return out;
}

export const monsterDetailPipeline: ScraperPipeline = {
  name: "monster-detail",
  async run(ctx) {
    if (!ctx.db) {
      logInfo("monster-detail", "DRY-RUN 未連線資料庫，略過詳細資料同步");
      return { fetchedCount: 0, upsertedCount: 0, skippedCount: 0 };
    }

    const allMonsters = await ctx.db
      .select({
        number: monsters.number,
        sourceUrl: monsters.sourceUrl,
        detailSyncedAt: monsters.detailSyncedAt,
      })
      .from(monsters)
      .where(eq(monsters.isActive, true))
      .orderBy(desc(monsters.number));

    const existingNumberSet = new Set(allMonsters.map((m) => m.number));
    const targetMonsters = ctx.force
      ? allMonsters.filter((m) => Boolean(m.sourceUrl))
      : allMonsters.filter((m) => Boolean(m.sourceUrl) && m.detailSyncedAt === null);

    const uniqueTitles: string[] = [];
    const seenTitles = new Set<string>();
    for (const m of targetMonsters) {
      const t = extractWikiTitle(m.sourceUrl);
      if (t && !seenTitles.has(t)) {
        seenTitles.add(t);
        uniqueTitles.push(t);
      }
    }

    const limitedTitles = ctx.limit ? uniqueTitles.slice(0, ctx.limit) : uniqueTitles;
    logInfo(
      "monster-detail",
      `待抓取 ${limitedTitles.length} 個 BiliWiki 獨立角色頁面（對應 ${targetMonsters.length} 筆怪物紀錄）`,
    );

    if (ctx.dryRun) {
      const sample = limitedTitles.slice(0, 5);
      const batch = sample.length > 0 ? await fetchWikitextBatch(sample) : new Map();
      let parsedCount = 0;
      for (const content of batch.values()) {
        parsedCount += parseBiliMonsterDetailWikitext(content).length;
      }
      logInfo(
        "monster-detail",
        `DRY-RUN 測試前 ${sample.length} 頁成功，共解析 ${parsedCount} 個角色形態`,
      );
      return {
        fetchedCount: limitedTitles.length,
        upsertedCount: 0,
        skippedCount: limitedTitles.length,
        metadata: { dryRun: true, sampleParsed: parsedCount },
      };
    }

    const detailMap = new Map<number, ParsedMonsterDetail>();
    const titleBatches = chunkArray(limitedTitles, 25);

    for (let i = 0; i < titleBatches.length; i++) {
      const batchTitles = titleBatches[i]!;
      try {
        const pages = await fetchWikitextBatch(batchTitles);
        for (const content of pages.values()) {
          const parsedList = parseBiliMonsterDetailWikitext(content);
          for (const d of parsedList) {
            if (existingNumberSet.has(d.number)) {
              detailMap.set(d.number, d);
            }
          }
        }
      } catch (err) {
        console.error(
          `[monster-detail] 批次 ${i + 1}/${titleBatches.length} 失敗:`,
          err instanceof Error ? err.message : String(err),
        );
      }
      if ((i + 1) % 20 === 0 || i + 1 === titleBatches.length) {
        logInfo(
          "monster-detail",
          `已完成 Wikitext 批次 ${i + 1}/${titleBatches.length}，累計解析 ${detailMap.size} 隻角色`,
        );
      }
      await sleep(120);
    }

    // Fetch original full-size PNG artwork URLs via batch imageinfo API
    const parsedNumbers = [...detailMap.keys()];
    const artworkMap = new Map<number, string>();
    const imgBatches = chunkArray(parsedNumbers, 50);

    for (let i = 0; i < imgBatches.length; i++) {
      try {
        const urls = await fetchArtworkUrlsBatch(imgBatches[i]!);
        for (const [num, url] of urls.entries()) {
          artworkMap.set(num, url);
        }
      } catch (err) {
        console.error(
          `[monster-detail] 立繪 URL 批次 ${i + 1}/${imgBatches.length} 失敗:`,
          err instanceof Error ? err.message : String(err),
        );
      }
      await sleep(80);
    }

    // Persist updates to Supabase concurrently (20x faster than sequential WAN updates)
    const now = new Date();
    const detailList = [...detailMap.values()];
    let updated = 0;
    await mapWithConcurrency(
      detailList,
      20,
      async (detail) => {
        const artworkUrl = artworkMap.get(detail.number) ?? null;
        await ctx
          .db!.update(monsters)
          .set({
            jpName: detail.jpName,
            race: detail.race,
            warType: detail.warType,
            luckSkill: detail.luckSkill,
            series: detail.series,
            cv: detail.cv,
            heroSlots: detail.heroSlots,
            recommendedFruits: detail.recommendedFruits,
            ...(detail.passives ? { passives: detail.passives } : {}),
            gaugePassives: detail.gaugePassives,
            connectSkill: detail.connectSkill,
            connectCondition: detail.connectCondition,
            shotSkill: detail.shotSkill,
            assistSkill: detail.assistSkill,
            mainBump: detail.mainBump,
            mainBumpElement: detail.mainBumpElement,
            mainBumpPower: detail.mainBumpPower,
            subBump: detail.subBump,
            subBumpElement: detail.subBumpElement,
            subBumpPower: detail.subBumpPower,
            hp: detail.hp,
            attack: detail.attack,
            speed: detail.speed,
            hp99: detail.hp99,
            attack99: detail.attack99,
            speed99: detail.speed99,
            ...(detail.strikeShot ? { strikeShot: detail.strikeShot } : {}),
            ssStage1: detail.ssStage1,
            ssStage2: detail.ssStage2,
            ssVoice: detail.ssVoice,
            evolutionChain: detail.evolutionChain,
            ...(artworkUrl ? { sourceArtworkUrl: artworkUrl } : {}),
            detailSyncedAt: now,
            updatedAt: now,
          })
          .where(eq(monsters.number, detail.number));
        updated++;
        if (updated % 500 === 0 || updated === detailList.length) {
          logInfo("monster-detail", `已寫入資料庫 ${updated}/${detailList.length} 筆`);
        }
      },
      0,
    );

    return {
      fetchedCount: limitedTitles.length,
      upsertedCount: updated,
      skippedCount: Math.max(0, targetMonsters.length - updated),
      metadata: {
        artworkUrlsFound: artworkMap.size,
      },
    };
  },
};
