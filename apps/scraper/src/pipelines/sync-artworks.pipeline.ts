import { and, desc, eq, isNotNull, isNull, monsters, or } from "@mnst/db";
import { createR2StorageFromEnv, isR2Configured } from "@mnst/storage";
import { fetchBuffer, mapWithConcurrency } from "../core/http.js";
import { type ScraperPipeline, logInfo } from "../core/pipeline.js";

const IMAGE_REFERER = "https://wiki.biligame.com/gwdz/";

export const syncArtworksPipeline: ScraperPipeline = {
  name: "sync-artworks",
  async run(ctx) {
    if (!ctx.db) {
      logInfo("sync-artworks", "DRY-RUN 未連線資料庫，略過立繪同步");
      return { fetchedCount: 0, upsertedCount: 0, skippedCount: 0 };
    }

    if (!ctx.dryRun && !isR2Configured()) {
      throw new Error("尚未設定 Cloudflare R2 環境變數，無法執行立繪上傳");
    }

    const whereCondition = ctx.force
      ? and(eq(monsters.isActive, true), isNotNull(monsters.sourceArtworkUrl))
      : and(
          eq(monsters.isActive, true),
          isNotNull(monsters.sourceArtworkUrl),
          or(isNull(monsters.cdnArtworkUrl), isNull(monsters.artworkSyncedAt)),
        );

    const baseQuery = ctx.db
      .select({
        number: monsters.number,
        sourceArtworkUrl: monsters.sourceArtworkUrl,
      })
      .from(monsters)
      .where(whereCondition)
      .orderBy(desc(monsters.number));

    const targets = ctx.limit ? await baseQuery.limit(ctx.limit) : await baseQuery;

    if (ctx.dryRun) {
      logInfo("sync-artworks", `DRY-RUN：共有 ${targets.length} 筆怪物立繪待同步至 R2`);
      return {
        fetchedCount: targets.length,
        upsertedCount: 0,
        skippedCount: targets.length,
        metadata: { dryRun: true },
      };
    }

    if (targets.length === 0) {
      logInfo("sync-artworks", "所有怪物立繪皆已是最新，無需同步");
      return { fetchedCount: 0, upsertedCount: 0, skippedCount: 0 };
    }

    const r2 = createR2StorageFromEnv();
    let uploaded = 0;
    let failed = 0;
    const failedNumbers: number[] = [];

    await mapWithConcurrency(
      targets,
      6,
      async (target) => {
        if (!target.sourceArtworkUrl) return;
        try {
          const raw = await fetchBuffer(target.sourceArtworkUrl, {
            referer: IMAGE_REFERER,
            maxRetries: 3,
          });
          const key = r2.monsterArtworkKey(target.number);
          const result = await r2.uploadImageAsWebp(key, raw, {
            maxWidth: 640,
            maxHeight: 640,
            quality: 88,
          });

          await ctx
            .db!.update(monsters)
            .set({
              cdnArtworkUrl: result.cdnUrl,
              artworkSyncedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(monsters.number, target.number));

          uploaded++;
          if (uploaded % 200 === 0) {
            logInfo("sync-artworks", `已同步 ${uploaded}/${targets.length} 張立繪至 R2`);
          }
        } catch (error) {
          failed++;
          failedNumbers.push(target.number);
          if (failed <= 20) {
            console.error(
              `[sync-artworks] 怪物 #${target.number} 立繪同步失敗:`,
              error instanceof Error ? error.message : String(error),
            );
          }
        }
      },
      60,
    );

    return {
      fetchedCount: targets.length,
      upsertedCount: uploaded,
      skippedCount: failed,
      metadata: {
        failedCount: failed,
        sampleFailedNumbers: failedNumbers.slice(0, 20),
      },
    };
  },
};
