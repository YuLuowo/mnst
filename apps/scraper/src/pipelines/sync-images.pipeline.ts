import { and, asc, eq, isNotNull, isNull, monsters, or } from "@mnst/db";
import { createR2StorageFromEnv, isR2Configured } from "@mnst/storage";
import { fetchBuffer, mapWithConcurrency } from "../core/http.js";
import { type ScraperPipeline, logInfo } from "../core/pipeline.js";

const IMAGE_REFERER = "https://wiki.biligame.com/gwdz/";

export const syncImagesPipeline: ScraperPipeline = {
  name: "sync-images",
  async run(ctx) {
    if (!ctx.db) {
      logInfo("sync-images", "DRY-RUN 未連線資料庫，略過圖片同步");
      return { fetchedCount: 0, upsertedCount: 0, skippedCount: 0 };
    }

    if (!ctx.dryRun && !isR2Configured()) {
      throw new Error("尚未設定 Cloudflare R2 環境變數，無法執行圖片上傳");
    }

    const whereCondition = ctx.force
      ? and(eq(monsters.isActive, true), isNotNull(monsters.sourceImageUrl))
      : and(
          eq(monsters.isActive, true),
          isNotNull(monsters.sourceImageUrl),
          or(isNull(monsters.cdnImageUrl), isNull(monsters.imageSyncedAt)),
        );

    const baseQuery = ctx.db
      .select({
        number: monsters.number,
        sourceImageUrl: monsters.sourceImageUrl,
      })
      .from(monsters)
      .where(whereCondition)
      .orderBy(asc(monsters.number));

    const targets = ctx.limit ? await baseQuery.limit(ctx.limit) : await baseQuery;

    if (ctx.dryRun) {
      logInfo("sync-images", `DRY-RUN：共有 ${targets.length} 筆怪物待同步圖片至 R2`);
      return {
        fetchedCount: targets.length,
        upsertedCount: 0,
        skippedCount: targets.length,
        metadata: { dryRun: true },
      };
    }

    if (targets.length === 0) {
      logInfo("sync-images", "所有怪物圖片皆已是最新，無需同步");
      return { fetchedCount: 0, upsertedCount: 0, skippedCount: 0 };
    }

    const r2 = createR2StorageFromEnv();
    let uploaded = 0;
    let failed = 0;
    const failedNumbers: number[] = [];

    await mapWithConcurrency(
      targets,
      5,
      async (target) => {
        if (!target.sourceImageUrl) return;
        try {
          const raw = await fetchBuffer(target.sourceImageUrl, {
            referer: IMAGE_REFERER,
            maxRetries: 3,
          });
          const key = r2.monsterImageKey(target.number);
          const result = await r2.uploadImageAsWebp(key, raw);

          await ctx
            .db!.update(monsters)
            .set({
              cdnImageUrl: result.cdnUrl,
              imageSyncedAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(monsters.number, target.number));

          uploaded++;
        } catch (error) {
          failed++;
          failedNumbers.push(target.number);
          console.error(
            `[sync-images] 怪物 #${target.number} 圖片同步失敗:`,
            error instanceof Error ? error.message : String(error),
          );
        }
      },
      100,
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
