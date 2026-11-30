import { Module } from "@nestjs/common";
import { DatabaseModule } from "./database/database.module.js";
import { ExQuestsController } from "./modules/ex-quests/ex-quests.controller.js";
import { ExQuestsService } from "./modules/ex-quests/ex-quests.service.js";
import { MonstersController } from "./modules/monsters/monsters.controller.js";
import { MonstersService } from "./modules/monsters/monsters.service.js";
import { QuestTiersController } from "./modules/quest-tiers/quest-tiers.controller.js";
import { QuestTiersService } from "./modules/quest-tiers/quest-tiers.service.js";
import { SchedulesController } from "./modules/schedules/schedules.controller.js";
import { SchedulesService } from "./modules/schedules/schedules.service.js";
import { SystemController } from "./modules/system/system.controller.js";

@Module({
  imports: [DatabaseModule],
  controllers: [
    MonstersController,
    SchedulesController,
    ExQuestsController,
    QuestTiersController,
    SystemController,
  ],
  providers: [MonstersService, SchedulesService, ExQuestsService, QuestTiersService],
})
export class AppModule {}
