export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "https://api.mnst.yuluowo.com/api/v1";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "https://mnst.yuluowo.com";

export const DISCORD_CLIENT_ID =
  process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID ||
  process.env.DISCORD_CLIENT_ID ||
  "1576964507870302291";

export const DISCORD_BOT_GUILD_INVITE_URL = `https://discord.com/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&permissions=19456&integration_type=0&scope=bot+applications.commands`;

export const DISCORD_BOT_USER_INSTALL_URL = `https://discord.com/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&integration_type=1&scope=applications.commands`;

export const GITHUB_REPO_URL = "https://github.com/YuLuowo/mnst";
export const GITHUB_ISSUES_URL = "https://github.com/YuLuowo/mnst/issues";

export interface EvolutionChainEntry {
  number: number;
  form: string;
}

export interface MonsterItem {
  number: number;
  name: string | null;
  jpName?: string | null;
  cdnImageUrl: string | null;
  sourceImageUrl: string | null;
  cdnArtworkUrl?: string | null;
  sourceArtworkUrl?: string | null;
  sourceUrl: string | null;
  element: string | null;
  battleType: string | null;
  evolution: string | null;
  obtainMethod: string | null;
  star: number | null;
  category: string | null;
  race?: string | null;
  warType?: string | null;
  luckSkill?: string | null;
  series?: string | null;
  cv?: string | null;
  heroSlots?: string | null;
  recommendedFruits?: string | null;
  info: string[];
  passives: string[];
  gaugePassives?: string[];
  abilities: string[];
  connectSkill?: string | null;
  connectCondition?: string | null;
  shotSkill?: string | null;
  assistSkill?: string | null;
  mainBump?: string | null;
  mainBumpElement?: string | null;
  mainBumpPower?: string | null;
  subBump?: string | null;
  subBumpElement?: string | null;
  subBumpPower?: string | null;
  hp?: string | null;
  attack?: string | null;
  speed?: string | null;
  hp99?: string | null;
  attack99?: string | null;
  speed99?: string | null;
  strikeShot: string | null;
  ssStage1?: string | null;
  ssStage2?: string | null;
  ssVoice?: string | null;
  evolutionChain?: EvolutionChainEntry[];
  detailSyncedAt?: string | null;
  lastSyncedAt: string;
  updatedAt: string;
}

export interface ScheduleItem {
  id: number;
  monsterNumber: number;
  questKey: string;
  startAt: string;
  endAt: string;
  difficulty: string;
  questName: string | null;
  questUrl: string | null;
  sourceImageUrl: string | null;
  cdnImageUrl: string | null;
  monster: {
    number: number;
    name: string | null;
    element: string | null;
    cdnImageUrl: string | null;
    sourceImageUrl: string | null;
  } | null;
}

export interface MonsterDetail extends MonsterItem {
  upcomingSchedules: Omit<ScheduleItem, "monster">[];
  exQuests: Array<{
    id: number;
    monsterNumber: number;
    category: string;
    sortOrder: number;
  }>;
}

export interface PaginatedMonsters {
  data: MonsterItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ExQuestEntry {
  id: number;
  monsterNumber: number;
  category: string;
  sortOrder: number;
  monster: {
    number: number;
    name: string | null;
    element: string | null;
    cdnImageUrl: string | null;
    sourceImageUrl: string | null;
  };
}

export interface QuestTierEntry {
  id: number;
  monsterNumber: number;
  tier: string;
  slotOrder: number;
  monster: {
    number: number;
    name: string | null;
    element: string | null;
    cdnImageUrl: string | null;
    sourceImageUrl: string | null;
  };
}

export interface ZekkyuQuestEntry {
  id: number;
  difficulty: string;
  questName: string;
  subLabel: string | null;
  guideUrl: string;
  monsterNumber: number | null;
  sourceImageUrl: string | null;
  sortOrder: number;
  monster: {
    number: number;
    name: string | null;
    element: string | null;
    cdnImageUrl: string | null;
    sourceImageUrl: string | null;
  } | null;
}

export interface EndgameQuestEntry {
  id: number;
  series: string;
  subGroup: string;
  stageName: string;
  guideUrl: string;
  monsterNumber: number | null;
  sourceImageUrl: string | null;
  sortOrder: number;
  monster: {
    number: number;
    name: string | null;
    element: string | null;
    cdnImageUrl: string | null;
    sourceImageUrl: string | null;
  } | null;
}

export interface GameEventItem {
  id: number;
  eventKey: string;
  source: string;
  category: string;
  title: string;
  description: string | null;
  startDate: string | null;
  endDate: string | null;
  periodLabel: string | null;
  year: number | null;
  bannerUrl: string | null;
  linkUrl: string | null;
  sortOrder: number;
}

export interface ScrapeRunItem {
  id: string;
  pipeline: string;
  status: string;
  fetchedCount: number;
  upsertedCount: number;
  skippedCount: number;
  durationMs: number;
  startedAt: string;
  finishedAt: string | null;
}

const RETRYABLE_STATUSES = new Set([502, 503, 504]);

async function apiFetch<T>(path: string, revalidate = 300): Promise<T> {
  const maxAttempts = 4;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(`${API_BASE_URL}${path}`, {
        next: { revalidate },
      });
      if (res.ok) {
        return (await res.json()) as T;
      }
      if (!RETRYABLE_STATUSES.has(res.status) || attempt === maxAttempts) {
        throw new Error(`API ${res.status}: ${path}`);
      }
      lastError = new Error(`API ${res.status}: ${path}`);
    } catch (err) {
      lastError = err;
      if (attempt === maxAttempts) break;
    }
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
  }

  throw lastError instanceof Error ? lastError : new Error(`API request failed: ${path}`);
}

export interface MonsterSearchParams {
  q?: string;
  element?: string;
  star?: string;
  battleType?: string;
  evolution?: string;
  abilities?: string[];
  page?: number;
  limit?: number;
}

export function buildMonsterQueryString(params: MonsterSearchParams): string {
  const sp = new URLSearchParams();
  if (params.q?.trim()) sp.set("q", params.q.trim());
  if (params.element) sp.set("element", params.element);
  if (params.star) sp.set("star", params.star);
  if (params.battleType) sp.set("battleType", params.battleType);
  if (params.evolution) sp.set("evolution", params.evolution);
  if (params.abilities && params.abilities.length > 0) {
    sp.set("abilities", params.abilities.join(","));
  }
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  return sp.toString();
}

export async function fetchMonsters(params: MonsterSearchParams): Promise<PaginatedMonsters> {
  const qs = buildMonsterQueryString(params);
  const res = await fetch(`${API_BASE_URL}/monsters${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`查詢怪物失敗 (${res.status})`);
  }
  return res.json() as Promise<PaginatedMonsters>;
}

export async function fetchMonsterByNumber(number: number): Promise<MonsterDetail | null> {
  const res = await fetch(`${API_BASE_URL}/monsters/${number}`, {
    next: { revalidate: 3600 },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`讀取怪物 #${number} 失敗 (${res.status})`);
  return res.json() as Promise<MonsterDetail>;
}

export async function fetchSchedules(
  status: "active" | "upcoming" | "today" | "all" = "upcoming",
  limit = 60,
): Promise<ScheduleItem[]> {
  const data = await apiFetch<{ data: ScheduleItem[] }>(
    `/schedules?status=${status}&limit=${limit}`,
    60,
  );
  return data.data;
}

export async function fetchExQuests(): Promise<Record<string, ExQuestEntry[]>> {
  const data = await apiFetch<{ data: Record<string, ExQuestEntry[]> }>("/ex-quests", 60);
  return data.data;
}

export async function fetchQuestTiers(): Promise<Record<string, QuestTierEntry[]>> {
  const data = await apiFetch<{ data: Record<string, QuestTierEntry[]> }>("/quest-tiers", 60);
  return data.data;
}

export async function fetchZekkyuQuests(): Promise<Record<string, ZekkyuQuestEntry[]>> {
  try {
    const data = await apiFetch<{ data: Record<string, ZekkyuQuestEntry[]> }>("/zekkyu-quests", 60);
    return data.data;
  } catch {
    return {};
  }
}

export async function fetchEndgameQuests(): Promise<
  Record<string, Record<string, EndgameQuestEntry[]>>
> {
  try {
    const data = await apiFetch<{
      data: Record<string, Record<string, EndgameQuestEntry[]>>;
    }>("/endgame-quests", 60);
    return data.data;
  } catch {
    return {};
  }
}

export async function fetchEvents(): Promise<{
  calendarEvents: GameEventItem[];
  collabs: GameEventItem[];
}> {
  try {
    const data = await apiFetch<{
      data: { calendarEvents: GameEventItem[]; collabs: GameEventItem[] };
    }>("/events", 60);
    return data.data;
  } catch {
    return { calendarEvents: [], collabs: [] };
  }
}

export async function fetchLatestMonsters(limit = 12): Promise<MonsterItem[]> {
  try {
    const data = await apiFetch<PaginatedMonsters>(`/monsters?limit=${limit}&page=1`, 300);
    return data.data;
  } catch {
    return [];
  }
}

export async function fetchScrapeRuns(): Promise<ScrapeRunItem[]> {
  try {
    const data = await apiFetch<{ data: ScrapeRunItem[] }>("/system/scrape-runs", 60);
    return data.data;
  } catch {
    return [];
  }
}

export async function fetchMonsterCount(): Promise<number> {
  try {
    const data = await apiFetch<PaginatedMonsters>("/monsters?limit=1", 300);
    return data.pagination.total;
  } catch {
    return 9312;
  }
}
