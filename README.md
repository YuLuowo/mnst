# MNST — 怪物彈珠繁體中文資料與攻略工具平台

專為繁體中文玩家打造的《怪物彈珠（Monster Strike）》一站式資料查詢與工具平台，整合網頁工具站、公開 REST API、自動化資料同步與 Discord Bot。

- **網站首頁**：https://mnst.yuluowo.com
- **API 文件（Swagger）**：https://api.mnst.yuluowo.com/docs
- **AI / LLM 索引**：https://mnst.yuluowo.com/llms.txt

---

## 核心功能

### 網頁平台（`apps/web`）
- **怪物彈珠圖鑑與多陷阱篩選**：收錄 9,300+ 隻全進化形態繁中圖鑑與立繪大圖，支援依屬性、星等、擊種、進化型態與多陷阱交集（AND）快速反查適正角色。
- **絕級降臨排程**：自動同步超絕、爆絕、轟絕、滅絕、黎絕排程，對應台灣伺服器時間（UTC+8）並支援一鍵加入 Google 行事曆。
- **破界星墓 & EX 關卡總覽**：彙整最新破界星墓（組別A / 組別B / 新階層）與破界星墓、天魔的孤城、禁忌之獄、超爆絕 EX 角色清單。
- **EX 周回計數器**：記錄總周回數、連續未出場數、出現率、累計運氣與至寶／結算加倍發動率，提供歷次出現間隔長條圖與戰績 PNG 匯出。
- **所持角色 Box & 制霸檢核表**：管理個人所持角色、破界星墓通關與 EX 制霸進度，並支援匯出進度圖卡。
- **隊伍編成與作業分享**：挑選 4 人隊伍與果實備註，一鍵生成分享連結或 PNG 作業圖卡。
- **英雄果實加擊計算機**：自動計算同族、擊種、戰型加擊總量，並主動偵測重複無效果實。
- **Discord 登入雲端同步**：登入 Discord 即可跨裝置同步角色 Box、制霸檢核表與 EX 周回計數器，並與 Discord Bot 即時連動。

### Discord Bot（`apps/bot`）
支援 Slash Commands，並與網頁版 EX 周回計數器、檢核表資料即時同步：
- `/ex`：即時查詢與互動更新 EX 周回計數（`+ 周回 1 場`、`- 退回 1 場`、`記錄 EX 出現`）。
- `/monster`：快速查詢單一怪物圖鑑資訊、被動技能與對應陷阱。
- `/search`：依屬性與多陷阱交集反查適正角色（支援分頁）。
- `/schedule`：查看目前進行中與近期台灣時間絕級降臨排程。
- `/progress`：查看個人破界星墓、EX 制霸與角色 Box 進度。

### 公開 REST API（`apps/api`）
提供公開唯讀端點供開發者或第三方工具串接（完整規格見 [Swagger 文件](https://api.mnst.yuluowo.com/docs)）：
- `GET /api/v1/monsters`：多條件與多陷阱篩選怪物圖鑑
- `GET /api/v1/monsters/:number`：查詢單一怪物詳情、近期排程與 EX 資訊
- `GET /api/v1/schedules`：查詢進行中或即將開放的絕級降臨排程
- `GET /api/v1/quest-tiers`：取得破界星墓關卡分組清單
- `GET /api/v1/ex-quests`：取得各系列 EX 關卡角色清單

---

## 專案架構

以 Turborepo + pnpm workspace 管理的 TypeScript Monorepo：

| 路徑 | 說明 |
| --- | --- |
| `apps/web` | Next.js 15 + Tailwind CSS v4 + shadcn/ui 前端網站（Vercel） |
| `apps/api` | NestJS + Fastify 後端 API 與 Discord OAuth2 驗證（Railway） |
| `apps/bot` | Discord.js v14 Slash Commands 機器人（Railway） |
| `apps/scraper` | 自動化資料同步與圖片轉檔爬蟲 CLI（GitHub Actions） |
| `packages/core` | 共用型別、Zod Schemas、彈珠術語對照與時區工具 |
| `packages/db` | Drizzle ORM Schema、Migrations 與 PostgreSQL 連線（Supabase） |
| `packages/storage` | Cloudflare R2 物件儲存與 WebP 圖片處理 |

---

## 本機開發

```bash
# 安裝依賴
pnpm install

# 建立環境變數設定檔（依實際環境填入）
cp .env.example .env

# 推送資料庫 Schema
pnpm db:push

# 啟動各服務開發模式
pnpm --filter @mnst/api dev   # API (http://localhost:3001/docs)
pnpm --filter @mnst/web dev   # Web (http://localhost:3000)
pnpm --filter @mnst/bot dev   # Discord Bot
```

---

## 免責聲明

本專案為玩家自製之非官方工具網站與開源專案，與 MIXI, Inc. 無任何關聯。遊戲內相關角色名稱、圖片與商標版權皆歸屬原權利人 MIXI, Inc. 所有。
