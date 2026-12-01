import { type DbInstance, createDb } from "@mnst/db";

let instance: DbInstance | null = null;

export function getBotDb(): DbInstance {
  if (!instance) {
    instance = createDb();
  }
  return instance;
}

export async function closeBotDb(): Promise<void> {
  if (instance) {
    await instance.close();
    instance = null;
  }
}

export const SITE_URL = process.env.WEB_ORIGIN?.replace(/\/+$/, "") || "https://mnst.yuluowo.com";
