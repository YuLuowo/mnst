import { and, asc, eq, gte, lte, monsters, questSchedules } from "@mnst/db";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  SlashCommandBuilder,
} from "discord.js";
import { SITE_URL, getBotDb } from "../lib/db.js";

export const scheduleCommand = {
  data: new SlashCommandBuilder()
    .setName("schedule")
    .setDescription("查詢絕級降臨排程（自動顯示你當地的動態倒數時間）")
    .addStringOption((opt) =>
      opt
        .setName("status")
        .setDescription("篩選狀態（預設為進行中 & 即將開放）")
        .addChoices(
          { name: "進行中 & 即將開放", value: "upcoming" },
          { name: "現在降臨中 (LIVE)", value: "active" },
          { name: "今日排程", value: "today" },
        ),
    )
    .addStringOption((opt) =>
      opt
        .setName("difficulty")
        .setDescription("難度篩選")
        .addChoices(
          { name: "黎絶", value: "黎絶" },
          { name: "轟絶", value: "轟絶" },
          { name: "爆絶", value: "爆絶" },
          { name: "超絶", value: "超絶" },
        ),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const status = interaction.options.getString("status") ?? "upcoming";
    const difficulty = interaction.options.getString("difficulty");
    const { db } = getBotDb();

    const now = new Date();
    const conditions = [];

    if (status === "active") {
      conditions.push(lte(questSchedules.startAt, now), gte(questSchedules.endAt, now));
    } else if (status === "today") {
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(now);
      endOfDay.setHours(23, 59, 59, 999);
      conditions.push(gte(questSchedules.endAt, startOfDay), lte(questSchedules.startAt, endOfDay));
    } else {
      conditions.push(gte(questSchedules.endAt, now));
    }

    if (difficulty) {
      conditions.push(eq(questSchedules.difficulty, difficulty));
    }

    await interaction.deferReply();

    const rows = await db
      .select({
        schedule: questSchedules,
        monsterName: monsters.name,
      })
      .from(questSchedules)
      .leftJoin(monsters, eq(questSchedules.monsterNumber, monsters.number))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(questSchedules.startAt))
      .limit(15);

    const lines =
      rows.length > 0
        ? rows.map(({ schedule, monsterName }) => {
            const startUnix = Math.floor(schedule.startAt.getTime() / 1000);
            const endUnix = Math.floor(schedule.endAt.getTime() / 1000);
            const isLive = schedule.startAt <= now && schedule.endAt >= now;
            const title = monsterName ?? schedule.questName ?? `No.${schedule.monsterNumber}`;
            const badge = isLive ? "🔴 **LIVE**" : "🕒";
            const diff = schedule.difficulty ? `[${schedule.difficulty}] ` : "";
            return `${badge} ${diff}[${title}](${SITE_URL}/monsters/${schedule.monsterNumber})\n> <t:${startUnix}:f> ～ <t:${endUnix}:t>（<t:${isLive ? endUnix : startUnix}:R>）`;
          })
        : ["目前此條件下沒有降臨排程。"];

    const embed = new EmbedBuilder()
      .setColor(0x09090b)
      .setTitle(`絕級降臨排程${difficulty ? ` · ${difficulty}` : ""}`)
      .setDescription(lines.join("\n"))
      .setFooter({ text: "MNST · mnst.yuluowo.com/schedules" })
      .setTimestamp();

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel("開啟絕級排程")
        .setStyle(ButtonStyle.Link)
        .setURL(`${SITE_URL}/schedules`),
    );

    await interaction.editReply({ embeds: [embed], components: [row] });
  },
};
