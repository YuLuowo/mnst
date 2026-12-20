import {
  API_BASE_URL,
  SITE_URL,
  fetchExQuests,
  fetchMonsterCount,
  fetchQuestTiers,
  fetchSchedules,
} from "@/lib/api";
import { formatTaiwanTime } from "@/lib/utils";
import { ABILITIES, ELEMENTS } from "@mnst/core";
import { NextResponse } from "next/server";

export const revalidate = 600;

export async function GET() {
  const [totalMonsters, questTiers, exQuests, schedules] = await Promise.all([
    fetchMonsterCount(),
    fetchQuestTiers().catch(() => ({})),
    fetchExQuests().catch(() => ({})),
    fetchSchedules("upcoming", 30).catch(() => []),
  ]);

  const lines: string[] = [
    "# MNST — 怪物彈珠圖鑑與繁體中文資料平台完整知識索引 (llms-full.txt)",
    "",
    `> 網站首頁：${SITE_URL}`,
    `> 精簡索引：${SITE_URL}/llms.txt`,
    `> Sitemap：${SITE_URL}/sitemap.xml`,
    `> 公開 REST API：${API_BASE_URL}`,
    "> 語系與時區：繁體中文 (zh-Hant-TW) / 台灣伺服器時間 (UTC+8)",
    `> 收錄怪物總數：${totalMonsters} 隻`,
    "",
    "## 平台功能與頁面",
    `- 首頁儀表板：${SITE_URL}/`,
    `- 怪物彈珠圖鑑與多陷阱交集篩選：${SITE_URL}/monsters`,
    `- 怪物詳細頁：${SITE_URL}/monsters/{number}（含動態 OG 圖卡、被動技能、SS、對應陷阱與 FAQ）`,
    `- 絕級降臨排程（台灣時間 UTC+8）：${SITE_URL}/schedules`,
    `- 絕級關卡一覽（黎絕/轟絕/爆絕/超絕/超絕廻，直連 GameWith 攻略）：${SITE_URL}/zekkyu`,
    `- 高難度關卡總覽（破界星墓、天魔、禁忌、未開、霸者之塔、EX）：${SITE_URL}/quests`,
    `- 聯動與活動一覽：${SITE_URL}/events`,
    `- 所持角色 Box & 制霸檢核表：${SITE_URL}/checker`,
    `- EX 周回計數器（長條圖、至寶/結算加倍統計、PNG 匯出）：${SITE_URL}/tools/ex-counter`,
    `- 4 人隊伍編成與作業分享器：${SITE_URL}/team-builder`,
    `- 英雄果實加擊計算機：${SITE_URL}/tools/fruits`,
    `- Discord Bot 使用教學與邀請連結：${SITE_URL}/bot`,
    `- 服務條款：${SITE_URL}/terms`,
    `- 隱私權政策：${SITE_URL}/privacy`,
    "",
    "## 篩選維度",
    `- 屬性：${ELEMENTS.join("、")}`,
    `- 對應陷阱（支援多條件 AND 交集）：${ABILITIES.join("、")}`,
    "",
    "## 破界星墓關卡完整清單",
  ];

  for (const [tier, items] of Object.entries(questTiers)) {
    lines.push(`### ${tier}（共 ${items.length} 關）`);
    for (const item of items) {
      const name = item.monster.name ?? `No.${item.monsterNumber}`;
      const elem = item.monster.element ? ` [${item.monster.element}]` : "";
      lines.push(
        `- 第 ${item.slotOrder} 關：${name} (#${item.monsterNumber})${elem} — ${SITE_URL}/monsters/${item.monsterNumber}`,
      );
    }
    lines.push("");
  }

  lines.push("## EX 關卡完整清單");
  for (const [category, items] of Object.entries(exQuests)) {
    lines.push(`### ${category} EX（共 ${items.length} 隻）`);
    for (const item of items) {
      const name = item.monster.name ?? `No.${item.monsterNumber}`;
      const elem = item.monster.element ? ` [${item.monster.element}]` : "";
      lines.push(
        `- ${name} (#${item.monsterNumber})${elem} — ${SITE_URL}/monsters/${item.monsterNumber}`,
      );
    }
    lines.push("");
  }

  lines.push("## 近期絕級降臨排程（台灣時間 UTC+8）");
  if (schedules.length === 0) {
    lines.push("- 目前尚無進行中或即將降臨的排程。");
  } else {
    for (const s of schedules.slice(0, 20)) {
      const name = s.monster?.name ?? s.questName ?? `No.${s.monsterNumber}`;
      lines.push(
        `- [${s.difficulty || "絕級"}] ${name} (#${s.monsterNumber})：${formatTaiwanTime(s.startAt)} ~ ${formatTaiwanTime(s.endAt)}`,
      );
    }
  }

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=600, s-maxage=600",
    },
  });
}
