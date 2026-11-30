import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ExQuestsService } from "./ex-quests.service.js";

@ApiTags("ExQuests")
@Controller("ex-quests")
export class ExQuestsController {
  constructor(private readonly exQuestsService: ExQuestsService) {}

  @Get()
  @ApiOperation({ summary: "取得各分類 EX 關卡列表" })
  async findAll() {
    return this.exQuestsService.findAll();
  }
}
