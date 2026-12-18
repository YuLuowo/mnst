import { type Database, asc, endgameQuests, eq, monsters } from "@mnst/db";
import { Inject, Injectable } from "@nestjs/common";
import { DRIZZLE_DB } from "../../database/database.module.js";

const SERIES_ORDER = ["天魔的孤城", "禁忌之獄", "未開的幻洞", "未開的砂宮", "霸者之塔"];

@Injectable()
export class EndgameQuestsService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async findAll() {
    const rows = await this.db
      .select({
        item: endgameQuests,
        monster: {
          number: monsters.number,
          name: monsters.name,
          element: monsters.element,
          cdnImageUrl: monsters.cdnImageUrl,
          sourceImageUrl: monsters.sourceImageUrl,
        },
      })
      .from(endgameQuests)
      .leftJoin(monsters, eq(endgameQuests.monsterNumber, monsters.number))
      .where(eq(endgameQuests.isActive, true))
      .orderBy(asc(endgameQuests.sortOrder));

    type Entry = (typeof rows)[number]["item"] & {
      monster: (typeof rows)[number]["monster"] | null;
    };

    const grouped: Record<string, Record<string, Entry[]>> = {};
    for (const s of SERIES_ORDER) {
      grouped[s] = {};
    }

    for (const row of rows) {
      const seriesBucket = grouped[row.item.series] ?? {};
      grouped[row.item.series] = seriesBucket;
      const subBucket = seriesBucket[row.item.subGroup] ?? [];
      seriesBucket[row.item.subGroup] = subBucket;
      subBucket.push({
        ...row.item,
        monster: row.monster?.number ? row.monster : null,
      });
    }

    return { data: grouped };
  }
}
