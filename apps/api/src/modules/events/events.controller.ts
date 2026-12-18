import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { EventsService } from "./events.service.js";

@ApiTags("Events & Collabs")
@Controller("events")
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  @ApiOperation({ summary: "取得活動日曆與歷代聯動活動一覽" })
  async findAll() {
    return this.eventsService.findAll();
  }
}
