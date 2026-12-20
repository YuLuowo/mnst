import { API_BASE_URL, SITE_URL, fetchMonsterCount } from "@/lib/api";
import { ABILITIES, ELEMENTS } from "@mnst/core";
import { NextResponse } from "next/server";

export const revalidate = 3600;

export async function GET() {
  const totalMonsters = await fetchMonsterCount();

  const content = [
    "# MNST — 怪物彈珠圖鑑與繁體中文資料平台 (Monster Strike Database)",
    "",
    `> 網站網址：${SITE_URL}`,
    `> 完整結構化知識檔：${SITE_URL}/llms-full.txt`,
    `> 公開 REST API：${API_BASE_URL}`,
    "> 語系與時區：繁體中文 (zh-Hant-TW)，所有降臨排程皆已對應台灣伺服器時間 (UTC+8)",
    "",
    "## 核心收錄內容",
    `- 怪物彈珠圖鑑：共收錄 ${totalMonsters} 隻怪物（含立繪大圖、HP/攻/速、友情技威力、SS 倍率、進化鏈、日文原名與多陷阱交集反查）`,
    "- 絕級降臨排程：每日自動同步最新超絕 / 爆絕 / 轟絕 / 滅絕 / 黎絕台服降臨時間",
    "- 高難度攻略總覽：破界星墓 15 關（組別A 5 關 / 組別B 5 關 / 新階層 5 關）與 EX 關卡（破界星墓、天魔的孤城、禁忌之獄、超絕/爆絕）",
    "- Discord Bot & 雲端同步：支援 Discord 帳號登入跨裝置同步角色 Box、檢核表與 EX 周回計數器，並提供 `/ex`、`/monster`、`/search`、`/schedule`、`/progress` Slash 指令",
    "- 圖片 CDN：所有怪物頭像皆轉為 WebP 託管於 https://cdn.yuluowo.com/mnst/monsters/{number}.webp",
    "",
    "## 主要頁面路由",
    `- 首頁儀表板：${SITE_URL}/`,
    `- 圖鑑與多陷阱篩選：${SITE_URL}/monsters`,
    `- 怪物詳情頁：${SITE_URL}/monsters/{number}（例如 ${SITE_URL}/monsters/9592）`,
    `- 絕級降臨排程（台灣時間）：${SITE_URL}/schedules`,
    `- 絕級關卡一覽（黎絕/轟絕/爆絕/超絕/超絕廻，直連 GameWith 攻略）：${SITE_URL}/zekkyu`,
    `- 高難度關卡總覽（破界星墓、天魔的孤城、禁忌之獄、未開、霸者之塔、EX）：${SITE_URL}/quests`,
    `- 聯動與活動一覽：${SITE_URL}/events`,
    `- 所持角色 Box 與破界星墓/EX 制霸檢核表：${SITE_URL}/checker`,
    `- 4 人隊伍編成與作業分享器：${SITE_URL}/team-builder`,
    `- 英雄果實加擊計算機：${SITE_URL}/tools/fruits`,
    `- EX 周回與出現計數器（含長條圖與 PNG 匯出）：${SITE_URL}/tools/ex-counter`,
    `- Discord Bot 使用教學與邀請連結：${SITE_URL}/bot`,
    `- 服務條款：${SITE_URL}/terms`,
    `- 隱私權政策：${SITE_URL}/privacy`,
    "",
    "## 支援篩選維度",
    `- 屬性：${ELEMENTS.join("、")}`,
    `- 對應陷阱：${ABILITIES.join("、")}`,
    "",
    "## REST API 端點",
    `- GET ${API_BASE_URL}/monsters?q=&element=&star=&battleType=&abilities=&page=1&limit=24`,
    `- GET ${API_BASE_URL}/monsters/{number}`,
    `- GET ${API_BASE_URL}/schedules?status=upcoming`,
    `- GET ${API_BASE_URL}/ex-quests`,
    `- GET ${API_BASE_URL}/quest-tiers`,
    `- GET ${API_BASE_URL}/zekkyu-quests`,
    `- GET ${API_BASE_URL}/endgame-quests`,
    `- GET ${API_BASE_URL}/events`,
    "- Swagger 文件：https://api.mnst.yuluowo.com/docs",
  ].join("\n");

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
