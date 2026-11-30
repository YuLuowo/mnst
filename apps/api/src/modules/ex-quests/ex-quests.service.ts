import { type Database, asc, eq, exQuests, monsters } from "@mnst/db";
import { Inject, Injectable } from "@nestjs/common";
import { DRIZZLE_DB } from "../../database/database.module.js";

@Injectable()
export class ExQuestsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async findAll() {
    const rows = await this.db
      .select({
        exQuest: exQuests,
        monster: {
          number: monsters.number,
          name: monsters.name,
          element: monsters.element,
          cdnImageUrl: monsters.cdnImageUrl,
          sourceImageUrl: monsters.sourceImageUrl,
        },
      })
      .from(exQuests)
      .innerJoin(monsters, eq(exQuests.monsterNumber, monsters.number))
      .where(eq(exQuests.isActive, true))
      .orderBy(asc(exQuests.category), asc(exQuests.sortOrder));

    const grouped: Record<
      string,
      Array<(typeof rows)[number]["exQuest"] & { monster: (typeof rows)[number]["monster"] }>
    > = {};
    for (const row of rows) {
      grouped[row.exQuest.category] ??= [];
      grouped[row.exQuest.category]!.push({
        ...row.exQuest,
        monster: row.monster,
      });
    }

    return { data: grouped };
  }
}
