import { scheduleQuerySchema } from "@mnst/core";
import { BadRequestException, Controller, Get, Query } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { SchedulesService } from "./schedules.service.js";

@ApiTags("Schedules")
@Controller("schedules")
export class SchedulesController {
  constructor(private readonly schedulesService: SchedulesService) {}

  @Get()
  @ApiOperation({ summary: "查詢絕級降臨排程" })
  @ApiQuery({
    name: "status",
    required: false,
    enum: ["active", "upcoming", "today", "all"],
    description: "狀態篩選（預設 upcoming）",
  })
  @ApiQuery({ name: "difficulty", required: false, description: "難度（超絶/爆絶/轟絶/黎絶等）" })
  async findAll(@Query() rawQuery: Record<string, unknown>) {
    const parsed = scheduleQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten().fieldErrors);
    }
    return this.schedulesService.findAll(parsed.data);
  }
}
