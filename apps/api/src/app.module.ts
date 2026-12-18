import { Module } from "@nestjs/common";
import { DatabaseModule } from "./database/database.module.js";
import { AuthController } from "./modules/auth/auth.controller.js";
import { AuthGuard } from "./modules/auth/auth.guard.js";
import { AuthService } from "./modules/auth/auth.service.js";
import { EndgameQuestsController } from "./modules/endgame-quests/endgame-quests.controller.js";
import { EndgameQuestsService } from "./modules/endgame-quests/endgame-quests.service.js";
import { EventsController } from "./modules/events/events.controller.js";
import { EventsService } from "./modules/events/events.service.js";
import { ExQuestsController } from "./modules/ex-quests/ex-quests.controller.js";
import { ExQuestsService } from "./modules/ex-quests/ex-quests.service.js";
import { MonstersController } from "./modules/monsters/monsters.controller.js";
import { MonstersService } from "./modules/monsters/monsters.service.js";
import { QuestTiersController } from "./modules/quest-tiers/quest-tiers.controller.js";
import { QuestTiersService } from "./modules/quest-tiers/quest-tiers.service.js";
import { SchedulesController } from "./modules/schedules/schedules.controller.js";
import { SchedulesService } from "./modules/schedules/schedules.service.js";
import { SystemController } from "./modules/system/system.controller.js";
import { UserDataController } from "./modules/user-data/user-data.controller.js";
import { UserDataService } from "./modules/user-data/user-data.service.js";
import { ZekkyuQuestsController } from "./modules/zekkyu-quests/zekkyu-quests.controller.js";
import { ZekkyuQuestsService } from "./modules/zekkyu-quests/zekkyu-quests.service.js";

@Module({
  imports: [DatabaseModule],
  controllers: [
    AuthController,
    UserDataController,
    MonstersController,
    SchedulesController,
    ExQuestsController,
    QuestTiersController,
    ZekkyuQuestsController,
    EndgameQuestsController,
    EventsController,
    SystemController,
  ],
  providers: [
    AuthService,
    AuthGuard,
    UserDataService,
    MonstersService,
    SchedulesService,
    ExQuestsService,
    QuestTiersService,
    ZekkyuQuestsService,
    EndgameQuestsService,
    EventsService,
  ],
})
export class AppModule {}
