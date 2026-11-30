import type { ScheduleQuery } from "@mnst/core";
import { type Database, and, asc, eq, gte, lte, monsters, questSchedules } from "@mnst/db";
import { Inject, Injectable } from "@nestjs/common";
import { DRIZZLE_DB } from "../../database/database.module.js";

@Injectable()
export class SchedulesService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async findAll(query: ScheduleQuery) {
    const now = new Date();
    const conditions = [];

    if (query.status === "active") {
      conditions.push(lte(questSchedules.startAt, now), gte(questSchedules.endAt, now));
    } else if (query.status === "upcoming") {
      conditions.push(gte(questSchedules.endAt, now));
    } else if (query.status === "today") {
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(now);
      endOfDay.setHours(23, 59, 59, 999);
      conditions.push(gte(questSchedules.endAt, startOfDay), lte(questSchedules.startAt, endOfDay));
    }

    if (query.difficulty) {
      conditions.push(eq(questSchedules.difficulty, query.difficulty));
    }

    const rows = await this.db
      .select({
        schedule: questSchedules,
        monster: {
          number: monsters.number,
          name: monsters.name,
          element: monsters.element,
          cdnImageUrl: monsters.cdnImageUrl,
          sourceImageUrl: monsters.sourceImageUrl,
        },
      })
      .from(questSchedules)
      .leftJoin(monsters, eq(questSchedules.monsterNumber, monsters.number))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(questSchedules.startAt))
      .limit(query.limit);

    return {
      data: rows.map(({ schedule, monster }) => ({
        ...schedule,
        monster: monster?.number ? monster : null,
      })),
    };
  }
}
