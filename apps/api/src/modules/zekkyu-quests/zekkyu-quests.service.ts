import { ZEKKYU_DIFFICULTIES } from "@mnst/core";
import { type Database, asc, eq, monsters, zekkyuQuests } from "@mnst/db";
import { Inject, Injectable } from "@nestjs/common";
import { DRIZZLE_DB } from "../../database/database.module.js";

@Injectable()
export class ZekkyuQuestsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async findAll() {
    const rows = await this.db
      .select({
        item: zekkyuQuests,
        monster: {
          number: monsters.number,
          name: monsters.name,
          element: monsters.element,
          cdnImageUrl: monsters.cdnImageUrl,
          sourceImageUrl: monsters.sourceImageUrl,
        },
      })
      .from(zekkyuQuests)
      .leftJoin(monsters, eq(zekkyuQuests.monsterNumber, monsters.number))
      .where(eq(zekkyuQuests.isActive, true))
      .orderBy(asc(zekkyuQuests.sortOrder));

    const grouped: Record<
      string,
      Array<(typeof rows)[number]["item"] & { monster: (typeof rows)[number]["monster"] | null }>
    > = {};

    for (const diff of ZEKKYU_DIFFICULTIES) {
      grouped[diff] = [];
    }

    for (const row of rows) {
      const bucket = grouped[row.item.difficulty] ?? [];
      grouped[row.item.difficulty] = bucket;
      bucket.push({
        ...row.item,
        monster: row.monster?.number ? row.monster : null,
      });
    }

    return { data: grouped };
  }
}
