import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { QuestTiersService } from "./quest-tiers.service.js";

@ApiTags("QuestTiers")
@Controller("quest-tiers")
export class QuestTiersController {
  constructor(private readonly questTiersService: QuestTiersService) {}

  @Get()
  @ApiOperation({ summary: "取得攻略階層清單（1-5 / 6-10）" })
  async findAll() {
    return this.questTiersService.findAll();
  }
}
