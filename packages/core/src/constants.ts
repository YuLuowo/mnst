export const ELEMENTS = ["火", "水", "木", "光", "闇"] as const;
export type Element = (typeof ELEMENTS)[number];

export const ABILITY_KEYWORD_MAP: Record<string, string> = {
  反重力护罩: "反重力護罩",
  反重力護罩: "反重力護罩",
  反伤害壁: "反傷害壁",
  反傷害壁: "反傷害壁",
  反传送: "反傳送",
  反傳送: "反傳送",
  扫雷者: "掃雷者",
  掃雷者: "掃雷者",
  飞行: "飛行",
  飛行: "飛行",
  反板块: "反板塊",
  反板塊: "反板塊",
  反风: "反風",
  反風: "反風",
  魔法阵: "反魔法陣/增幅",
  魔法陣: "反魔法陣/增幅",
  反减速壁: "反減速壁",
  反減速壁: "反減速壁",
  反转移壁: "反移轉壁",
  反移轉壁: "反移轉壁",
  反减速板: "反減速板",
  反減速板: "反減速板",
};

export const ABILITIES = [
  "反重力護罩",
  "反傷害壁",
  "反傳送",
  "掃雷者",
  "飛行",
  "反板塊",
  "反風",
  "反魔法陣/增幅",
  "反減速壁",
  "反移轉壁",
  "反減速板",
] as const;
export type Ability = (typeof ABILITIES)[number];

/**
 * OpenCC 簡繁轉換後的《怪物彈珠》台版慣用術語校正表
 */
export const MONSTER_STRIKE_GLOSSARY: Array<[RegExp, string]> = [
  [/反轉移壁/g, "反移轉壁"],
  [/轉移壁/g, "移轉壁"],
  [/反傷壁/g, "反傷害壁"],
  [/掃雷/g, "掃雷"],
  [/魔族/g, "魔族"],
];

export const EX_QUEST_CATEGORIES = ["破界星墓", "天魔的孤城", "禁忌之獄", "超絕/爆絕"] as const;
export type ExQuestCategory = (typeof EX_QUEST_CATEGORIES)[number];

export const QUEST_TIERS = ["組別A", "組別B", "新階層", "1-5", "6-10"] as const;
export type QuestTier = (typeof QUEST_TIERS)[number];

export const ZEKKYU_DIFFICULTIES = ["黎絕", "轟絕", "爆絕", "超絕", "超絕・廻"] as const;
export type ZekkyuDifficulty = (typeof ZEKKYU_DIFFICULTIES)[number];

export const PIPELINE_NAMES = [
  "monster",
  "monster-detail",
  "sync-images",
  "sync-artworks",
  "schedule",
  "ex-quest",
  "quest-tier",
  "zekkyu-quest",
  "events",
  "endgame-quests",
] as const;
export type PipelineName = (typeof PIPELINE_NAMES)[number];

export const SCRAPE_STATUSES = ["RUNNING", "SUCCESS", "FAILED", "ABORTED"] as const;
export type ScrapeStatus = (typeof SCRAPE_STATUSES)[number];
