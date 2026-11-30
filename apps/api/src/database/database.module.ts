import { type Database, type DbInstance, createDb } from "@mnst/db";
import { Global, Inject, Module, type OnModuleDestroy } from "@nestjs/common";

export const DB_INSTANCE = Symbol("DB_INSTANCE");
export const DRIZZLE_DB = Symbol("DRIZZLE_DB");

@Global()
@Module({
  providers: [
    {
      provide: DB_INSTANCE,
      useFactory: (): DbInstance => createDb(),
    },
    {
      provide: DRIZZLE_DB,
      useFactory: (instance: DbInstance): Database => instance.db,
      inject: [DB_INSTANCE],
    },
  ],
  exports: [DRIZZLE_DB, DB_INSTANCE],
})
export class DatabaseModule implements OnModuleDestroy {
  constructor(@Inject(DB_INSTANCE) private readonly instance: DbInstance) {}

  async onModuleDestroy(): Promise<void> {
    await this.instance.close();
  }
}
