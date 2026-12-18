import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { EndgameQuestsService } from "./endgame-quests.service.js";

@ApiTags("Endgame Quests")
@Controller("endgame-quests")
export class EndgameQuestsController {
  constructor(private readonly endgameQuestsService: EndgameQuestsService) {}

  @Get()
  @ApiOperation({ summary: "取得常駐高難度關卡一覽（天魔的孤城 / 禁忌之獄 / 未開 / 霸者之塔）" })
  async findAll() {
    return this.endgameQuestsService.findAll();
  }
}
