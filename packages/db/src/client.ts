import { type PostgresJsDatabase, drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";

export type Database = PostgresJsDatabase<typeof schema>;

export interface CreateDbOptions {
  connectionString?: string;
  /**
   * Supabase Transaction Pooler (Port 6543) 必須關閉 prepared statements。
   * 預設依據連線字串是否含 :6543 或 pgbouncer=true 自動判斷。
   */
  prepare?: boolean;
  max?: number;
}

export interface DbInstance {
  db: Database;
  sql: postgres.Sql;
  close: () => Promise<void>;
}

export function createDb(options: CreateDbOptions = {}): DbInstance {
  const connectionString =
    options.connectionString || process.env.DATABASE_URL || process.env.DIRECT_URL;

  if (!connectionString) {
    throw new Error("缺少資料庫連線字串：請設定 DATABASE_URL 或 DIRECT_URL");
  }

  const isPooler =
    connectionString.includes(":6543") || connectionString.includes("pgbouncer=true");
  const prepare = options.prepare ?? !isPooler;

  const client = postgres(connectionString, {
    prepare,
    max: options.max ?? (isPooler ? 10 : 5),
    idle_timeout: 20,
    connect_timeout: 15,
  });

  const db = drizzle(client, { schema });

  return {
    db,
    sql: client,
    close: async () => {
      await client.end({ timeout: 5 });
    },
  };
}
