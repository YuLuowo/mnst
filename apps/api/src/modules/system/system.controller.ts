import { type Database, desc, scrapeRuns, sql } from "@mnst/db";
import { Controller, Get, Inject } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { DRIZZLE_DB } from "../../database/database.module.js";

@ApiTags("System")
@Controller()
export class SystemController {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  @Get("health")
  @ApiOperation({ summary: "服務健康檢查（含資料庫連線驗證）" })
  async health() {
    await this.db.execute(sql`SELECT 1`);
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
    };
  }

  @Get("system/scrape-runs")
  @ApiOperation({ summary: "查詢最近 20 筆爬蟲同步紀錄" })
  async getScrapeRuns() {
    const runs = await this.db
      .select()
      .from(scrapeRuns)
      .orderBy(desc(scrapeRuns.startedAt))
      .limit(20);
    return { data: runs };
  }
}
