# mnst — Monster Strike Platform

以 Turborepo 建置的《怪物彈珠》資料平台，整合自動化資料爬蟲、Cloudflare R2 圖片 CDN、Supabase PostgreSQL 與 NestJS 高性能 API。

## 架構概覽

- **`apps/scraper`** (`@mnst/scraper`)：ETL 資料爬蟲與 Cloudflare R2 圖片增量同步 CLI（GitHub Actions 排程）
- **`apps/api`** (`@mnst/api`)：NestJS + Fastify 後端 API（部署於 Railway → `api.mnst.yuluowo.com`）
- **`apps/web`**（規劃中）：Next.js 前端（部署於 Vercel → `mnst.yuluowo.com`）
- **`apps/bot`**（規劃中）：Discord Bot（部署於 Railway）
- **`packages/core`** (`@mnst/core`)：共用領域常數、Zod Schemas、彈珠術語與時區工具
- **`packages/db`** (`@mnst/db`)：Drizzle ORM Schema、SQL Migrations、Supabase Client
- **`packages/storage`** (`@mnst/storage`)：Cloudflare R2 S3 Client 與 `sharp` WebP 圖片處理

## 快速開始

```bash
# 1. 安裝依賴
pnpm install

# 2. 複製環境變數範本並填入實際值
cp .env.example .env

# 3. 推送或遷移資料庫結構至 Supabase
pnpm db:push

# 4. 測試爬蟲 (Dry-Run 模式，不寫入資料庫)
pnpm scrape -- monster --dry-run
pnpm scrape -- schedule --dry-run

# 5. 啟動 NestJS API 開發伺服器 (http://localhost:3001/docs)
pnpm --filter @mnst/api dev
```
