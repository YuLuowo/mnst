import { type Database, asc, eq, monsters, questTierItems } from "@mnst/db";
import { Inject, Injectable } from "@nestjs/common";
import { DRIZZLE_DB } from "../../database/database.module.js";

@Injectable()
export class QuestTiersService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async findAll() {
    const rows = await this.db
      .select({
        item: questTierItems,
        monster: {
          number: monsters.number,
          name: monsters.name,
          element: monsters.element,
          cdnImageUrl: monsters.cdnImageUrl,
          sourceImageUrl: monsters.sourceImageUrl,
        },
      })
      .from(questTierItems)
      .innerJoin(monsters, eq(questTierItems.monsterNumber, monsters.number))
      .where(eq(questTierItems.isActive, true))
      .orderBy(asc(questTierItems.tier), asc(questTierItems.slotOrder));

    const grouped: Record<
      string,
      Array<(typeof rows)[number]["item"] & { monster: (typeof rows)[number]["monster"] }>
    > = {};

    for (const row of rows) {
      grouped[row.item.tier] ??= [];
      grouped[row.item.tier]!.push({
        ...row.item,
        monster: row.monster,
      });
    }

    return { data: grouped };
  }
}
