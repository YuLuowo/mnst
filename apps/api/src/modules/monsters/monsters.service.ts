import type { MonsterQuery } from "@mnst/core";
import {
  type Database,
  and,
  arrayContains,
  asc,
  count,
  desc,
  eq,
  exQuests,
  gte,
  ilike,
  monsters,
  or,
  questSchedules,
} from "@mnst/db";
import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { DRIZZLE_DB } from "../../database/database.module.js";

@Injectable()
export class MonstersService {
  constructor(@Inject(DRIZZLE_DB) private readonly db: Database) {}

  async findAll(query: MonsterQuery) {
    const conditions = [eq(monsters.isActive, true)];

    if (query.q) {
      const asNumber = Number.parseInt(query.q, 10);
      if (Number.isFinite(asNumber) && String(asNumber) === query.q) {
        conditions.push(
          or(
            eq(monsters.number, asNumber),
            ilike(monsters.name, `%${query.q}%`),
            ilike(monsters.jpName, `%${query.q}%`),
          )!,
        );
      } else {
        conditions.push(
          or(ilike(monsters.name, `%${query.q}%`), ilike(monsters.jpName, `%${query.q}%`))!,
        );
      }
    }

    if (query.element) {
      conditions.push(eq(monsters.element, query.element));
    }
    if (query.star !== undefined) {
      conditions.push(eq(monsters.star, query.star));
    }
    if (query.battleType) {
      conditions.push(eq(monsters.battleType, query.battleType));
    }
    if (query.evolution) {
      conditions.push(eq(monsters.evolution, query.evolution));
    }
    if (query.abilities && query.abilities.length > 0) {
      conditions.push(arrayContains(monsters.abilities, query.abilities));
    }

    const whereClause = and(...conditions);
    const offset = (query.page - 1) * query.limit;

    const [items, totalRows] = await Promise.all([
      this.db
        .select()
        .from(monsters)
        .where(whereClause)
        .orderBy(desc(monsters.number))
        .limit(query.limit)
        .offset(offset),
      this.db.select({ total: count() }).from(monsters).where(whereClause),
    ]);

    const total = totalRows[0]?.total ?? 0;

    return {
      data: items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findAllForSitemap() {
    const rows = await this.db
      .select({
        number: monsters.number,
        updatedAt: monsters.updatedAt,
      })
      .from(monsters)
      .where(eq(monsters.isActive, true))
      .orderBy(desc(monsters.number));

    return { data: rows };
  }

  async findByNumber(number: number) {
    const [monster] = await this.db
      .select()
      .from(monsters)
      .where(and(eq(monsters.number, number), eq(monsters.isActive, true)))
      .limit(1);

    if (!monster) {
      throw new NotFoundException(`找不到編號 #${number} 的怪物`);
    }

    const now = new Date();
    const [upcomingSchedules, exEntries] = await Promise.all([
      this.db
        .select()
        .from(questSchedules)
        .where(and(eq(questSchedules.monsterNumber, number), gte(questSchedules.endAt, now)))
        .orderBy(asc(questSchedules.startAt))
        .limit(10),
      this.db
        .select()
        .from(exQuests)
        .where(and(eq(exQuests.monsterNumber, number), eq(exQuests.isActive, true))),
    ]);

    return {
      ...monster,
      upcomingSchedules,
      exQuests: exEntries,
    };
  }
}
