import { ABILITIES, ELEMENTS } from "@mnst/core";
import { and, arrayContains, count, desc, eq, monsters } from "@mnst/db";
import {
  ActionRowBuilder,
  ButtonBuilder,
  type ButtonInteraction,
  ButtonStyle,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { SITE_URL, getBotDb } from "../lib/db.js";

const ABILITY_CHOICES = ABILITIES.map((a) => ({ name: a, value: a }));
const ELEMENT_CHOICES = ELEMENTS.map((e) => ({ name: `${e}屬性`, value: e }));
const PAGE_SIZE = 10;

interface SearchState {
  element?: string;
  battleType?: string;
  star?: number;
  abilities: string[];
  page: number;
}

function encodeSearchState(state: SearchState): string {
  const parts = [
    state.element ?? "",
    state.battleType ?? "",
    state.star ? String(state.star) : "",
    state.abilities.map((a) => ABILITIES.indexOf(a as (typeof ABILITIES)[number])).join(","),
    String(state.page),
  ];
  return `srch:${parts.join("|")}`;
}

function decodeSearchState(customId: string): SearchState | null {
  if (!customId.startsWith("srch:")) return null;
  const parts = customId.slice(5).split("|");
  if (parts.length < 5) return null;
  const element = parts[0] || undefined;
  const battleType = parts[1] || undefined;
  const starNum = parts[2] ? Number.parseInt(parts[2], 10) : undefined;
  const abilities = parts[3]
    ? parts[3]
        .split(",")
        .map((idx) => ABILITIES[Number.parseInt(idx, 10)])
        .filter((v): v is (typeof ABILITIES)[number] => Boolean(v))
    : [];
  const page = Math.max(1, Number.parseInt(parts[4] ?? "1", 10) || 1);
  return { element, battleType, star: starNum, abilities, page };
}

async function buildSearchReply(state: SearchState) {
  const { db } = getBotDb();
  const conditions = [eq(monsters.isActive, true)];

  if (state.element) conditions.push(eq(monsters.element, state.element));
  if (state.battleType) conditions.push(eq(monsters.battleType, state.battleType));
  if (state.star) conditions.push(eq(monsters.star, state.star));
  if (state.abilities.length > 0) {
    conditions.push(arrayContains(monsters.abilities, state.abilities));
  }

  const whereClause = and(...conditions);
  const offset = (state.page - 1) * PAGE_SIZE;

  const [items, totalRows] = await Promise.all([
    db
      .select({
        number: monsters.number,
        name: monsters.name,
        element: monsters.element,
        battleType: monsters.battleType,
        evolution: monsters.evolution,
        star: monsters.star,
      })
      .from(monsters)
      .where(whereClause)
      .orderBy(desc(monsters.number))
      .limit(PAGE_SIZE)
      .offset(offset),
    db.select({ total: count() }).from(monsters).where(whereClause),
  ]);

  const total = totalRows[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const filterSummary = [
    state.element ? `屬性:${state.element}` : null,
    state.battleType ? `擊種:${state.battleType}` : null,
    state.star ? `★${state.star}` : null,
    state.abilities.length > 0 ? `陷阱:${state.abilities.join("+")}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const lines =
    items.length > 0
      ? items.map(
          (m) =>
            `**#${m.number}** [${m.name ?? "未命名"}](${SITE_URL}/monsters/${m.number}) — ${m.element ?? ""} / ${m.battleType ?? ""} / ${m.evolution ?? ""}`,
        )
      : ["找不到符合條件的角色，建議減少部分陷阱後再試。"];

  const embed = new EmbedBuilder()
    .setColor(0x09090b)
    .setTitle(`多陷阱篩選結果（共 ${total} 筆）`)
    .setDescription(`${filterSummary || "全部角色"}\n\n${lines.join("\n")}`)
    .setFooter({ text: `第 ${state.page} / ${totalPages} 頁 · MNST` });

  const webParams = new URLSearchParams({ searched: "1" });
  if (state.element) webParams.set("element", state.element);
  if (state.battleType) webParams.set("battleType", state.battleType);
  if (state.star) webParams.set("star", String(state.star));
  if (state.abilities.length > 0) webParams.set("abilities", state.abilities.join(","));

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(encodeSearchState({ ...state, page: Math.max(1, state.page - 1) }))
      .setLabel("上一頁")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(state.page <= 1),
    new ButtonBuilder()
      .setCustomId(encodeSearchState({ ...state, page: Math.min(totalPages, state.page + 1) }))
      .setLabel("下一頁")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(state.page >= totalPages),
    new ButtonBuilder()
      .setLabel("在網頁查看全部")
      .setStyle(ButtonStyle.Link)
      .setURL(`${SITE_URL}/monsters?${webParams.toString()}`),
  );

  return { embeds: [embed], components: [row] };
}

export const searchCommand = {
  data: new SlashCommandBuilder()
    .setName("search")
    .setDescription("依屬性、擊種、星等與多陷阱交集（AND）反查角色")
    .addStringOption((opt) =>
      opt
        .setName("ability1")
        .setDescription("對應陷阱 1")
        .addChoices(...ABILITY_CHOICES),
    )
    .addStringOption((opt) =>
      opt
        .setName("ability2")
        .setDescription("對應陷阱 2")
        .addChoices(...ABILITY_CHOICES),
    )
    .addStringOption((opt) =>
      opt
        .setName("ability3")
        .setDescription("對應陷阱 3")
        .addChoices(...ABILITY_CHOICES),
    )
    .addStringOption((opt) =>
      opt
        .setName("element")
        .setDescription("屬性")
        .addChoices(...ELEMENT_CHOICES),
    )
    .addStringOption((opt) =>
      opt
        .setName("battle_type")
        .setDescription("擊種")
        .addChoices({ name: "反射", value: "反射" }, { name: "貫通", value: "貫通" }),
    )
    .addIntegerOption((opt) =>
      opt
        .setName("star")
        .setDescription("星等")
        .addChoices({ name: "★6", value: 6 }, { name: "★5", value: 5 }, { name: "★4", value: 4 }),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const abilities = [
      interaction.options.getString("ability1"),
      interaction.options.getString("ability2"),
      interaction.options.getString("ability3"),
    ].filter((v): v is string => Boolean(v));

    const state: SearchState = {
      element: interaction.options.getString("element") ?? undefined,
      battleType: interaction.options.getString("battle_type") ?? undefined,
      star: interaction.options.getInteger("star") ?? undefined,
      abilities: [...new Set(abilities)],
      page: 1,
    };

    await interaction.deferReply();
    await interaction.editReply(await buildSearchReply(state));
  },
};

export async function handleSearchButton(interaction: ButtonInteraction): Promise<void> {
  const state = decodeSearchState(interaction.customId);
  if (!state) return;
  await interaction.deferUpdate();
  await interaction.editReply(await buildSearchReply(state));
}
