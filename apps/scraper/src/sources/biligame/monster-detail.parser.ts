import { extractAbilities, normalizeElement } from "@mnst/core";
import type { EvolutionChainEntry } from "@mnst/db";
import { toTraditional } from "../../core/converter.js";

export interface ParsedMonsterDetail {
  number: number;
  name: string | null;
  category: string | null;
  star: number | null;
  element: string | null;
  battleType: string | null;
  evolution: string | null;
  obtainMethod: string | null;
  info: string[];
  abilities: string[];
  jpName: string | null;
  race: string | null;
  warType: string | null;
  luckSkill: string | null;
  series: string | null;
  cv: string | null;
  heroSlots: string | null;
  recommendedFruits: string | null;
  passives: string[] | null;
  gaugePassives: string[];
  connectSkill: string | null;
  connectCondition: string | null;
  shotSkill: string | null;
  assistSkill: string | null;
  mainBump: string | null;
  mainBumpElement: string | null;
  mainBumpPower: string | null;
  subBump: string | null;
  subBumpElement: string | null;
  subBumpPower: string | null;
  hp: string | null;
  attack: string | null;
  speed: string | null;
  hp99: string | null;
  attack99: string | null;
  speed99: string | null;
  strikeShot: string | null;
  ssStage1: string | null;
  ssStage2: string | null;
  ssVoice: string | null;
  evolutionChain: EvolutionChainEntry[];
}

function extractTemplates(wikitext: string, templateName: string): string[] {
  const results: string[] = [];
  const marker = `{{${templateName}`;
  let searchFrom = 0;

  while (searchFrom < wikitext.length) {
    const start = wikitext.indexOf(marker, searchFrom);
    if (start === -1) break;

    const afterMarker = wikitext[start + marker.length];
    if (
      afterMarker !== undefined &&
      afterMarker !== "|" &&
      afterMarker !== "\n" &&
      afterMarker !== " " &&
      afterMarker !== "}"
    ) {
      searchFrom = start + marker.length;
      continue;
    }

    let depth = 0;
    let i = start;
    while (i < wikitext.length) {
      if (wikitext[i] === "{" && wikitext[i + 1] === "{") {
        depth++;
        i += 2;
      } else if (wikitext[i] === "}" && wikitext[i + 1] === "}") {
        depth--;
        i += 2;
        if (depth === 0) {
          results.push(wikitext.slice(start + 2, i - 2));
          searchFrom = i;
          break;
        }
      } else {
        i++;
      }
    }
    if (depth !== 0) break;
  }

  return results;
}

function parseTemplateParams(body: string): Record<string, string> {
  const params: Record<string, string> = {};
  const firstPipe = body.indexOf("|");
  if (firstPipe === -1) return params;

  const content = body.slice(firstPipe + 1);
  let depthCurly = 0;
  let depthSquare = 0;
  let current = "";
  const chunks: string[] = [];

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1];
    if (ch === "{" && next === "{") {
      depthCurly++;
      current += "{{";
      i++;
    } else if (ch === "}" && next === "}") {
      depthCurly = Math.max(0, depthCurly - 1);
      current += "}}";
      i++;
    } else if (ch === "[" && next === "[") {
      depthSquare++;
      current += "[[";
      i++;
    } else if (ch === "]" && next === "]") {
      depthSquare = Math.max(0, depthSquare - 1);
      current += "]]";
      i++;
    } else if (ch === "|" && depthCurly === 0 && depthSquare === 0) {
      chunks.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current) chunks.push(current);

  for (const chunk of chunks) {
    const eqIdx = chunk.indexOf("=");
    if (eqIdx === -1) continue;
    const key = chunk.slice(0, eqIdx).trim();
    const val = chunk.slice(eqIdx + 1).trim();
    if (key) params[key] = val;
  }

  return params;
}

function cleanWikiText(raw: string | undefined, preserveNewlines = false): string | null {
  if (!raw) return null;
  let text = raw
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<br\s*\/?>/gi, preserveNewlines ? "\n" : " ")
    .replace(/<\/?(?:b|i|u|span|font|div|p|small|strong)[^>]*>/gi, "")
    .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, "$1")
    .replace(/'''?/g, "")
    .replace(/\{\{[^}]+\}\}/g, "");

  if (preserveNewlines) {
    text = text
      .split("\n")
      .map((line) => line.trim().replace(/^\*+\s*/, "• "))
      .filter(Boolean)
      .join("\n")
      .trim();
  } else {
    text = text.replace(/\s+/g, " ").trim();
  }

  if (
    !text ||
    text === "无" ||
    text === "無" ||
    text === "无推荐" ||
    text === "-" ||
    text === "—"
  ) {
    return null;
  }
  return text;
}

function cleanTraditional(raw: string | undefined, preserveNewlines = false): string | null {
  const cleaned = cleanWikiText(raw, preserveNewlines);
  if (!cleaned) return null;
  return toTraditional(cleaned);
}

function splitSlashList(raw: string | undefined): string[] {
  const cleaned = cleanTraditional(raw, false);
  if (!cleaned) return [];
  return cleaned
    .split(/[/／、+]+/)
    .map((s) => s.trim())
    .filter((s) => s && s !== "無" && s !== "无");
}

function cleanNumberStat(raw: string | undefined): string | null {
  const cleaned = cleanWikiText(raw, false);
  if (!cleaned) return null;
  if (cleaned === "待公开" || cleaned === "?") return null;
  return cleaned;
}

export function parseBiliMonsterDetailWikitext(wikitext: string): ParsedMonsterDetail[] {
  // 1. Parse evolution chain from {{角色形态选卡|编号=...|形态=...}}
  const evolutionChain: EvolutionChainEntry[] = [];
  const seenChain = new Set<number>();
  for (const tpl of extractTemplates(wikitext, "角色形态选卡")) {
    const p = parseTemplateParams(tpl);
    const num = Number.parseInt((p.编号 ?? "").trim(), 10);
    const form = cleanTraditional(p.形态, false);
    if (Number.isFinite(num) && num > 0 && form && !seenChain.has(num)) {
      seenChain.add(num);
      evolutionChain.push({ number: num, form });
    }
  }

  // Fallback evolution chain from {{统一定义}}
  if (evolutionChain.length === 0) {
    const unified = extractTemplates(wikitext, "统一定义")[0];
    if (unified) {
      const p = parseTemplateParams(unified);
      const pairs: Array<[string, string]> = [
        ["进化前编号", "進化前"],
        ["进化编号", "進化"],
        ["神化编号", "神化"],
        ["兽神化编号", "獸神化"],
        ["兽改编号", "獸神化・改"],
        ["真兽神化编号", "真獸神化"],
      ];
      for (const [key, label] of pairs) {
        const num = Number.parseInt((p[key] ?? "").trim(), 10);
        if (Number.isFinite(num) && num > 0 && !seenChain.has(num)) {
          seenChain.add(num);
          evolutionChain.push({ number: num, form: label });
        }
      }
    }
  }

  // 2. Parse each {{角色图鉴|...}} block
  const details: ParsedMonsterDetail[] = [];
  for (const tpl of extractTemplates(wikitext, "角色图鉴")) {
    const p = parseTemplateParams(tpl);
    const num = Number.parseInt((p.图鉴编号 ?? "").trim(), 10);
    if (!Number.isFinite(num) || num <= 0) continue;

    // BiliWiki stores CV under |评分= (unless it's purely numeric)
    const rawCv = cleanWikiText(p.评分, false);
    const cv = rawCv && !/^\d+(?:\.\d+)?$/.test(rawCv) && rawCv !== "待公开" ? rawCv : null;

    const passivesList = splitSlashList(p.被动技能);
    const gaugePassives = splitSlashList(p.聚能被动);
    const connectSkill = cleanTraditional(p.连携技能, false);
    const race = cleanTraditional(p.种族, false);
    const warType = cleanTraditional(p.战型, false);
    const luckSkill = cleanTraditional(p.运气技能, false);
    const battleType = cleanTraditional(p.击种类型, false);
    const starParsed = Number.parseInt((p.星数 ?? "").replace(/[^\d]/g, ""), 10);
    const star =
      Number.isFinite(starParsed) && starParsed >= 1 && starParsed <= 10 ? starParsed : null;
    const info = [
      battleType ? `${battleType}${gaugePassives.length > 0 ? "聚能" : ""}` : null,
      race,
      warType,
      luckSkill,
    ].filter((v): v is string => Boolean(v));
    const abilities = extractAbilities(
      [...passivesList, ...gaugePassives, connectSkill ?? ""].filter(Boolean),
    );

    details.push({
      number: num,
      name: cleanTraditional(p.角色名称, false),
      category: cleanTraditional(p.弹珠类型, false),
      star,
      element: normalizeElement(cleanTraditional(p.属性, false)),
      battleType,
      evolution: cleanTraditional(p.弹珠形态, false),
      obtainMethod: cleanTraditional(p.入手方式, false),
      info,
      abilities,
      jpName: cleanWikiText(p.角色日文名, false),
      race,
      warType,
      luckSkill,
      series: cleanTraditional(p.所属系列, false),
      cv,
      heroSlots: cleanTraditional(p.英雄果实, false),
      recommendedFruits: cleanTraditional(p.推荐果实, false),
      passives: passivesList.length > 0 ? passivesList : null,
      gaugePassives,
      connectSkill,
      connectCondition: cleanTraditional(p.连携条件, false),
      shotSkill: cleanTraditional(p.弹射技能, false),
      assistSkill: cleanTraditional(p.协助技能, false),
      mainBump: cleanTraditional(p.主友情, false),
      mainBumpElement: cleanTraditional(p.主友情属性, false),
      mainBumpPower: cleanNumberStat(p.主威力),
      subBump: cleanTraditional(p.副友情, false),
      subBumpElement: cleanTraditional(p.副友情属性, false),
      subBumpPower: cleanNumberStat(p.副威力),
      hp: cleanNumberStat(p.HP),
      attack: cleanNumberStat(p.攻击力),
      speed: cleanNumberStat(p.速度),
      hp99: cleanNumberStat(p.九九HP),
      attack99: cleanNumberStat(p.九九攻击力),
      speed99: cleanNumberStat(p.九九速度),
      strikeShot: cleanTraditional(p.SS, false),
      ssStage1: cleanTraditional(p["1阶段解说"], true),
      ssStage2: cleanTraditional(p["2阶段解说"], true),
      ssVoice: cleanWikiText(p.SS台词日语, false),
      evolutionChain,
    });
  }

  return details;
}
