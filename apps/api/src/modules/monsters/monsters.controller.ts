import { monsterQuerySchema } from "@mnst/core";
import { BadRequestException, Controller, Get, Param, ParseIntPipe, Query } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { MonstersService } from "./monsters.service.js";

@ApiTags("Monsters")
@Controller("monsters")
export class MonstersController {
  constructor(private readonly monstersService: MonstersService) {}

  @Get()
  @ApiOperation({ summary: "查詢怪物圖鑑列表（支援多條件與陷阱篩選）" })
  @ApiQuery({ name: "q", required: false, description: "名稱關鍵字或圖鑑編號" })
  @ApiQuery({ name: "element", required: false, description: "屬性（火/水/木/光/闇）" })
  @ApiQuery({ name: "star", required: false, description: "星等" })
  @ApiQuery({ name: "abilities", required: false, description: "對應陷阱（逗號分隔）" })
  @ApiQuery({ name: "page", required: false, description: "頁碼（預設 1）" })
  @ApiQuery({ name: "limit", required: false, description: "每頁筆數（預設 24，最大 100）" })
  async findAll(@Query() rawQuery: Record<string, unknown>) {
    const parsed = monsterQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten().fieldErrors);
    }
    return this.monstersService.findAll(parsed.data);
  }

  @Get("sitemap")
  @ApiOperation({ summary: "取得全站怪物編號與更新時間清單（供 Sitemap 使用）" })
  async findAllForSitemap() {
    return this.monstersService.findAllForSitemap();
  }

  @Get(":number")
  @ApiOperation({ summary: "取得單一怪物詳細資料" })
  async findByNumber(@Param("number", ParseIntPipe) number: number) {
    return this.monstersService.findByNumber(number);
  }
}
