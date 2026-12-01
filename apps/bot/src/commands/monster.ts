import { and, desc, eq, ilike, monsters, or } from "@mnst/db";
import {
  ActionRowBuilder,
  type AutocompleteInteraction,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { SITE_URL, getBotDb } from "../lib/db.js";

export const monsterCommand = {
  data: new SlashCommandBuilder()
    .setName("monster")
    .setDescription("查詢單一怪物圖鑑詳細資訊")
    .addStringOption((opt) =>
      opt
        .setName("query")
        .setDescription("輸入怪物名稱或圖鑑編號（支援自動補全）")
        .setRequired(true)
        .setAutocomplete(true),
    ),

  async autocomplete(interaction: AutocompleteInteraction) {
    const focused = interaction.options.getFocused().trim();
    const { db } = getBotDb();

    const conditions = [eq(monsters.isActive, true)];
    if (focused) {
      const asNum = Number.parseInt(focused, 10);
      if (Number.isFinite(asNum) && String(asNum) === focused) {
        conditions.push(or(eq(monsters.number, asNum), ilike(monsters.name, `%${focused}%`))!);
      } else {
        conditions.push(ilike(monsters.name, `%${focused}%`));
      }
    }

    const rows = await db
      .select({
        number: monsters.number,
        name: monsters.name,
        element: monsters.element,
      })
      .from(monsters)
      .where(and(...conditions))
      .orderBy(desc(monsters.number))
      .limit(20);

    await interaction.respond(
      rows.map((m) => ({
        name: `#${m.number} ${m.name ?? "未命名"}${m.element ? ` (${m.element})` : ""}`.slice(
          0,
          100,
        ),
        value: String(m.number),
      })),
    );
  },

  async execute(interaction: ChatInputCommandInteraction) {
    const raw = interaction.options.getString("query", true).trim();
    const { db } = getBotDb();

    const asNum = Number.parseInt(raw, 10);
    const whereClause =
      Number.isFinite(asNum) && String(asNum) === raw
        ? and(eq(monsters.isActive, true), eq(monsters.number, asNum))
        : and(eq(monsters.isActive, true), ilike(monsters.name, `%${raw}%`));

    const [monster] = await db
      .select()
      .from(monsters)
      .where(whereClause)
      .orderBy(desc(monsters.number))
      .limit(1);

    if (!monster) {
      await interaction.reply({
        content: `找不到符合「${raw}」的怪物資料。`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const name = monster.name ?? `No.${monster.number}`;
    const img = monster.cdnImageUrl ?? monster.sourceImageUrl;
    const detailUrl = `${SITE_URL}/monsters/${monster.number}`;

    const embed = new EmbedBuilder()
      .setColor(0x09090b)
      .setTitle(`#${monster.number} ${name}`)
      .setURL(detailUrl)
      .addFields(
        {
          name: "基本資料",
          value:
            [
              monster.element ? `屬性：${monster.element}` : null,
              monster.battleType ? `擊種：${monster.battleType}` : null,
              monster.evolution ? `型態：${monster.evolution}` : null,
              monster.star ? `星等：★${monster.star}` : null,
            ]
              .filter(Boolean)
              .join(" · ") || "—",
        },
        {
          name: "入手方式 / 分類",
          value: `${monster.obtainMethod ?? "—"} / ${monster.category ?? "—"}`,
          inline: true,
        },
        {
          name: "對應陷阱",
          value: monster.abilities.length > 0 ? monster.abilities.join("、") : "無主要陷阱紀錄",
        },
        {
          name: "完整被動技能",
          value:
            monster.passives.length > 0 ? monster.passives.join(" / ").slice(0, 1024) : "無資料",
        },
        {
          name: "Strike Shot (SS)",
          value: (monster.strikeShot ?? "無資料").slice(0, 1024),
        },
      )
      .setFooter({ text: "MNST · mnst.yuluowo.com" });

    if (img) embed.setThumbnail(img);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setLabel("開啟網頁圖鑑").setStyle(ButtonStyle.Link).setURL(detailUrl),
    );

    await interaction.reply({ embeds: [embed], components: [row] });
  },
};
