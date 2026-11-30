import { load } from "cheerio";
import { fetchJson, fetchText, mapWithConcurrency } from "../../core/http.js";

export interface WikiConfig {
  tableHeader: string;
  printColumn: string;
  parameters: string;
  tableFooter: string;
  limit: number;
}

function findScriptVariable(pattern: RegExp, scriptText: string): string {
  const match = scriptText.match(pattern);
  if (!match?.[1]) return "";
  return match[1]
    .replace(/\\"/g, '"')
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t");
}

export function parseWikiConfig(html: string): WikiConfig {
  const $ = load(html);
  const scriptText = $("script")
    .map((_, el) => $(el).html() ?? "")
    .get()
    .join("\n");

  let tableHeader = findScriptVariable(
    /var tableHeader\s*=\s*\(\s*\(\s*"(.*?)"\s*\)\.replace\("\{ \|",\s*"\{\|"\)\s*;/,
    scriptText,
  );
  if (!tableHeader) {
    tableHeader = findScriptVariable(
      /var tableHeader\s*=\s*\(\s*\(\s*'(.*?)'\s*\)\.replace\("\{ \|",\s*"\{\|"\)\s*;/,
      scriptText,
    );
  }
  let printColumn = findScriptVariable(
    /var printColumn\s*=\s*paramsFormmatter\(\s*"(.*?)",\s*"\|\?"\s*\)\s*;/,
    scriptText,
  );
  let parameters = findScriptVariable(
    /var parameters\s*=\s*paramsFormmatter\(\(\s*"(.*?)"\s*\)\.replace\(.*?\),\s*"\|"\s*\)\s*;/,
    scriptText,
  );

  const limitMatch = scriptText.match(/var limit\s*=\s*(\d+)\s*;/);
  const limit = limitMatch?.[1] ? Number.parseInt(limitMatch[1], 10) : 100;

  printColumn = printColumn
    ? `|?${printColumn.replace(/,/g, "|?")}`
    : "|?统一编号|?最新形态|?角色名称|?属性|?评分|?入手方式|?统一ID|?另外编号|?最新形态2|?统一星数|?弹珠类型|?统一属性";

  parameters = parameters
    ? `|${parameters.replace(/:/g, "=").replace(/,/g, "|")}`
    : "|sort=统一ID|template=角色筛选图鉴新/行|headers=hide|format=template|link=none|order=desc";

  if (tableHeader.startsWith("{ |")) {
    tableHeader = tableHeader.replace("{ |", "{|");
  }

  return { tableHeader, printColumn, parameters, tableFooter: "&ensp;", limit };
}

export function buildConditions(html: string): string {
  const $ = load(html);
  const conditions: Record<string, string[]> = {};
  let suffix = "";

  $(".btn.queryParams.selected").each((_, el) => {
    const cond = String($(el).data("conditions") || "").trim();
    if (!cond) return;
    const $parent = $(el).closest("tr");
    const keyRaw = $parent.data("ask-key");
    const key = keyRaw ? String(keyRaw) : "";
    if (!key) {
      suffix += cond;
    } else {
      conditions[key] ??= [];
      conditions[key].push(cond);
    }
  });

  let result = "";
  for (const [key, vals] of Object.entries(conditions)) {
    result += `[[${key}${vals.join("||")}]]`;
  }
  if (!result && !suffix) result = "[[分类:角色名称]]";
  return result + suffix;
}

export function parseCount(html: string): number {
  const text = load(html).root().text();
  const match = text.match(/(\d[\d,]*)/);
  if (!match?.[1]) throw new Error("無法解析 BiliGame Wiki 計數結果");
  return Number.parseInt(match[1].replace(/,/g, ""), 10);
}

async function wikiAsk(apiUrl: string, referer: string, wikitext: string): Promise<string> {
  const params = new URLSearchParams({
    format: "json",
    action: "parse",
    text: wikitext,
    contentmodel: "wikitext",
  });
  const data = await fetchJson<{ parse?: { text?: { "*": string } } }>(`${apiUrl}?${params}`, {
    referer,
  });
  return data.parse?.text?.["*"] ?? "";
}

export async function fetchAllWikiPages<T>(options: {
  pageUrl: string;
  apiUrl: string;
  parsePage: (html: string) => T[];
  getKey: (row: T) => string | number;
  concurrency?: number;
  delayMs?: number;
  maxPages?: number;
}): Promise<{ rows: T[]; totalReported: number; pagesFetched: number }> {
  const { pageUrl, apiUrl, parsePage, getKey, concurrency = 3, delayMs = 200, maxPages } = options;

  const pageHtml = await fetchText(pageUrl, { referer: pageUrl });
  const config = parseWikiConfig(pageHtml);
  const conditions = buildConditions(pageHtml);
  const countHtml = await wikiAsk(apiUrl, pageUrl, `{{#ask:${conditions}|format=count}}`);
  const totalReported = parseCount(countHtml);

  const totalPages = Math.max(1, Math.ceil(totalReported / config.limit));
  const pagesToFetch = maxPages ? Math.min(totalPages, maxPages) : totalPages;
  const pageNumbers = Array.from({ length: pagesToFetch }, (_, i) => i + 1);

  const pageChunks = await mapWithConcurrency(
    pageNumbers,
    concurrency,
    async (page) => {
      const offset = (page - 1) * config.limit;
      const parameters = `${config.parameters}|limit=${config.limit}|offset=${offset}`;
      const query = `${config.tableHeader}{{#ask:${conditions}${config.printColumn}${parameters}}}${config.tableFooter}`;
      const html = await wikiAsk(apiUrl, pageUrl, query);
      return parsePage(html);
    },
    delayMs,
  );

  const deduped = new Map<string | number, T>();
  for (const chunk of pageChunks) {
    for (const row of chunk) {
      deduped.set(getKey(row), row);
    }
  }

  return {
    rows: [...deduped.values()],
    totalReported,
    pagesFetched: pagesToFetch,
  };
}
