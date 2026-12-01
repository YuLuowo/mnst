import {
  count,
  eq,
  exQuests,
  questTierItems,
  userExCounters,
  userMonsters,
  userQuestProgress,
  users,
} from "@mnst/db";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { SITE_URL, getBotDb } from "../lib/db.js";

function bar(current: number, total: number): string {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0;
  const filled = Math.round(pct / 10);
  return `\`${"█".repeat(filled)}${"░".repeat(10 - filled)}\` **${current}/${total} (${pct}%)**`;
}

export const progressCommand = {
  data: new SlashCommandBuilder()
    .setName("progress")
    .setDescription("查看你的破界星墓通關率、EX 制霸進度與所持 Box 總數")
    .addBooleanOption((opt) =>
      opt.setName("public").setDescription("是否公開顯示於頻道（預設僅自己可見）"),
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    const isPublic = interaction.options.getBoolean("public") ?? false;
    await interaction.deferReply({
      flags: isPublic ? undefined : MessageFlags.Ephemeral,
    });

    const { db } = getBotDb();
    const [userRow] = await db
      .select()
      .from(users)
      .where(eq(users.discordId, interaction.user.id))
      .limit(1);

    if (!userRow) {
      await interaction.editReply({
        content: `尚未找到你的雲端紀錄！請先前往 ${SITE_URL} 使用 Discord 登入，或直接使用 \`/ex\` 開始記錄。`,
      });
      return;
    }

    const [tierTotalRows, exTotalRows, boxCountRows, exCounterCountRows, progressRows] =
      await Promise.all([
        db.select({ total: count() }).from(questTierItems).where(eq(questTierItems.isActive, true)),
        db.select({ total: count() }).from(exQuests).where(eq(exQuests.isActive, true)),
        db.select({ total: count() }).from(userMonsters).where(eq(userMonsters.userId, userRow.id)),
        db
          .select({ total: count() })
          .from(userExCounters)
          .where(eq(userExCounters.userId, userRow.id)),
        db.select().from(userQuestProgress).where(eq(userQuestProgress.userId, userRow.id)),
      ]);

    const tierTotal = tierTotalRows[0]?.total ?? 0;
    const exTotal = exTotalRows[0]?.total ?? 0;
    const boxTotal = boxCountRows[0]?.total ?? 0;
    const exCounterCount = exCounterCountRows[0]?.total ?? 0;

    let starTombCleared = 0;
    let exCleared = 0;
    let exLuckMax = 0;

    for (const row of progressRows) {
      if (row.questKey.startsWith("star-tomb:")) {
        if (row.cleared) starTombCleared++;
      } else if (row.questKey.startsWith("ex:")) {
        if (row.cleared) exCleared++;
        if (row.luckMax) exLuckMax++;
      }
    }

    const embed = new EmbedBuilder()
      .setColor(0x09090b)
      .setAuthor({
        name: `${userRow.name ?? interaction.user.username} 的 MNST 制霸紀錄`,
        iconURL: interaction.user.displayAvatarURL({ size: 64 }),
      })
      .addFields(
        {
          name: "破界星墓通關進度",
          value: bar(starTombCleared, tierTotal),
        },
        {
          name: "EX 關卡通關進度",
          value: bar(exCleared, exTotal),
        },
        {
          name: "EX 關卡極運進度",
          value: bar(exLuckMax, exTotal),
        },
        {
          name: "我的角色 Box",
          value: `已收錄 **${boxTotal}** 隻`,
          inline: true,
        },
        {
          name: "已追蹤 EX 計數器",
          value: `**${exCounterCount}** 個關卡`,
          inline: true,
        },
      )
      .setFooter({ text: "MNST · mnst.yuluowo.com/checker" })
      .setTimestamp();

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel("開啟網頁檢核表")
        .setStyle(ButtonStyle.Link)
        .setURL(`${SITE_URL}/checker`),
      new ButtonBuilder()
        .setLabel("開啟 EX 計數器")
        .setStyle(ButtonStyle.Link)
        .setURL(`${SITE_URL}/tools/ex-counter`),
    );

    await interaction.editReply({ embeds: [embed], components: [row] });
  },
};
