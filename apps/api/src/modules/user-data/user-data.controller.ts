import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { AuthGuard, type AuthenticatedRequest } from "../auth/auth.guard.js";
import { UserDataService } from "./user-data.service.js";

@ApiTags("UserData")
@Controller("me")
@UseGuards(AuthGuard)
export class UserDataController {
  constructor(private readonly userDataService: UserDataService) {}

  @Get("sync")
  @ApiOperation({ summary: "取得登入使用者的全部雲端同步資料（Box / 制霸進度 / EX 計數 / 隊伍）" })
  async getSync(@Req() req: AuthenticatedRequest) {
    return this.userDataService.getAllSyncData(req.user!.sub);
  }

  @Put("monsters")
  @ApiOperation({ summary: "同步所持角色 Box 清單" })
  async syncMonsters(@Req() req: AuthenticatedRequest, @Body() body: { ownedMonsters?: number[] }) {
    if (!Array.isArray(body?.ownedMonsters)) {
      throw new BadRequestException("ownedMonsters 必須為數字陣列");
    }
    return this.userDataService.replaceOwnedMonsters(req.user!.sub, body.ownedMonsters);
  }

  @Put("quest-progress")
  @ApiOperation({ summary: "同步破界星墓與 EX 制霸進度" })
  async syncQuestProgress(
    @Req() req: AuthenticatedRequest,
    @Body() body: { questProgress?: Record<string, { cleared: boolean; luckMax: boolean }> },
  ) {
    if (!body?.questProgress || typeof body.questProgress !== "object") {
      throw new BadRequestException("questProgress 必須為物件");
    }
    return this.userDataService.upsertQuestProgress(req.user!.sub, body.questProgress);
  }

  @Put("ex-counters")
  @ApiOperation({ summary: "同步 EX 周回計數器資料" })
  async syncExCounters(
    @Req() req: AuthenticatedRequest,
    @Body() body: { exCounters?: Record<string, Record<string, unknown>> },
  ) {
    if (!body?.exCounters || typeof body.exCounters !== "object") {
      throw new BadRequestException("exCounters 必須為物件");
    }
    return this.userDataService.upsertExCounters(req.user!.sub, body.exCounters);
  }

  @Post("teams")
  @ApiOperation({ summary: "儲存個人 4 人隊伍至雲端" })
  async createTeam(
    @Req() req: AuthenticatedRequest,
    @Body()
    body: {
      questName?: string;
      strategyNote?: string;
      monsterNumbers?: number[];
      slotMemos?: string[];
    },
  ) {
    return this.userDataService.createTeam(req.user!.sub, {
      questName: body.questName ?? "",
      strategyNote: body.strategyNote ?? "",
      monsterNumbers: Array.isArray(body.monsterNumbers) ? body.monsterNumbers : [],
      slotMemos: Array.isArray(body.slotMemos) ? body.slotMemos : [],
    });
  }

  @Delete("teams/:id")
  @ApiOperation({ summary: "刪除已儲存的個人隊伍" })
  async deleteTeam(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.userDataService.deleteTeam(req.user!.sub, id);
  }
}
