import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { ZekkyuQuestsService } from "./zekkyu-quests.service.js";

@ApiTags("Zekkyu Quests")
@Controller("zekkyu-quests")
export class ZekkyuQuestsController {
  constructor(private readonly zekkyuQuestsService: ZekkyuQuestsService) {}

  @Get()
  @ApiOperation({ summary: "取得絕級關卡一覽（黎絕 / 轟絕 / 爆絕 / 超絕 / 超絕・廻）" })
  async findAll() {
    return this.zekkyuQuestsService.findAll();
  }
}
