import { type Database, asc, desc, eq, gameEvents } from "@mnst/db";
import { Inject, Injectable } from "@nestjs/common";
import { DRIZZLE_DB } from "../../database/database.module.js";

@Injectable()
export class EventsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async findAll() {
    const rows = await this.db
      .select()
      .from(gameEvents)
      .where(eq(gameEvents.isActive, true))
      .orderBy(desc(gameEvents.year), asc(gameEvents.sortOrder));

    const calendarEvents = rows.filter((r) => r.source === "biligame");
    const collabs = rows.filter((r) => r.source === "gamewith");

    return {
      data: {
        calendarEvents,
        collabs,
      },
    };
  }
}
