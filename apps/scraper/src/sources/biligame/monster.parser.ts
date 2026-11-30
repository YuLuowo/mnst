import { extractAbilities } from "@mnst/core";
import { load } from "cheerio";

export interface RawMonsterRow {
  number: number;
  name: string | null;
  sourceImageUrl: string | null;
  sourceUrl: string | null;
  element: string | null;
  battleType: string | null;
  evolution: string | null;
  obtainMethod: string | null;
  star: number | null;
  category: string | null;
  info: string[];
  passives: string[];
  abilities: string[];
  strikeShot: string | null;
}

export function resolveFullImageUrl(src: string, baseUrl: string): string {
  const resolved = new URL(src, baseUrl);
  if (resolved.pathname.includes("/thumb/")) {
    const parts = resolved.pathname.split("/thumb/");
    const prefix = parts[0] ?? "";
    const after = parts[1] ?? "";
    const lastSlash = after.lastIndexOf("/");
    const filePath = lastSlash > -1 ? after.slice(0, lastSlash) : after;
    return `${resolved.protocol}//${resolved.host}${prefix}/${filePath}`;
  }
  return resolved.href;
}

export function parseMonsters(
  html: string,
  baseUrl = "https://wiki.biligame.com/gwdz",
): RawMonsterRow[] {
  const $ = load(html);
  const trRows = $("tr[data-param1]").toArray();
  const candidates = trRows.length > 0 ? trRows : $("div.mw-parser-output > p").toArray();
  const monsters: RawMonsterRow[] = [];

  for (const row of candidates) {
    const $row = $(row);
    const text = $row.text();
    if ($row.is("p") && !text.startsWith('|-class="divsort"')) continue;

    const readParam = (index: number): string | null => {
      const attrVal = $row.attr(`data-param${index}`);
      if (attrVal) return attrVal.trim() || null;
      const match = text.match(new RegExp(`data-param${index}="([^"]*)"`));
      return match?.[1]?.trim() || null;
    };

    const element = readParam(1);
    const evolution = readParam(2);
    const obtainMethod = readParam(3);
    const starText = readParam(4);
    const parsedStar = starText ? Number.parseInt(starText, 10) : Number.NaN;
    const star = Number.isFinite(parsedStar) ? parsedStar : null;
    const category = readParam(5);

    let numberStr: string | null = text.match(/NO\.(\d+)/)?.[1] ?? null;
    let sourceImageUrl: string | null = null;

    const img = $row.find("img").first();
    if (img.length) {
      const src = img.attr("src");
      if (src) {
        sourceImageUrl = resolveFullImageUrl(src, baseUrl);
        const imgMatch = src.match(/70px-(\d+)\.jpg/) ?? src.match(/(\d+)(?=\.jpg|$)/);
        if (imgMatch?.[1]) numberStr = imgMatch[1];
      }
    }

    const links = $row
      .find("a[href]")
      .filter((_, a) => {
        const href = $(a).attr("href") || "";
        return href.startsWith("/gwdz/") && !href.includes("index.php?title=");
      })
      .toArray();

    let name: string | null = null;
    let sourceUrl: string | null = null;
    if (links.length > 0) {
      const lastLink = $(links[links.length - 1]!);
      const href = lastLink.attr("href");
      if (href) sourceUrl = new URL(href, baseUrl).href;
      name = lastLink.text().trim() || null;
    }

    let info: string[] = [];
    let passives: string[] = [];
    let abilities: string[] = [];
    let strikeShot: string | null = null;

    let next = $row.next();
    while (next.length && !next.is("p") && !next.attr("data-param1")) {
      const infoText = next.find("th.juse-xx").text().trim();
      if (infoText) {
        info = infoText
          .split("/")
          .map((x) => x.trim())
          .filter(Boolean);
      }

      const passiveText = next.find("th.juse-bd").text().trim();
      if (passiveText) {
        passives = passiveText
          .replace(/\+/g, "/")
          .split("/")
          .map((x) => x.trim())
          .filter(Boolean);
        abilities = extractAbilities(passives);
      }

      const ssText = next.find("th.juse-ss").text().trim();
      if (ssText) strikeShot = ssText;

      next = next.next();
    }

    if (!numberStr) continue;
    const number = Number.parseInt(numberStr, 10);
    if (!Number.isFinite(number) || number <= 0) continue;

    monsters.push({
      number,
      name,
      sourceImageUrl,
      sourceUrl,
      element,
      battleType: info[0]?.slice(0, 2) || null,
      evolution,
      obtainMethod,
      star,
      category,
      info,
      passives,
      abilities,
      strikeShot,
    });
  }

  return monsters;
}
