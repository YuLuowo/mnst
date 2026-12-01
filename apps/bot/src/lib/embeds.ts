import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from "discord.js";
import { SITE_URL } from "./db.js";
import type { ExCounterData, ExTargetInfo } from "./ex-service.js";

function renderProgressBar(current: number, max: number, segments = 10): string {
  const ratio = Math.min(1, Math.max(0, max > 0 ? current / max : 0));
  const filled = Math.round(ratio * segments);
  return `${"█".repeat(filled)}${"░".repeat(segments - filled)} ${Math.round(ratio * 100)}%`;
}

export function buildExCounterMessage(
  target: ExTargetInfo,
  data: ExCounterData,
  ownerDiscordId: string,
) {
  const displayName = data.customName?.trim() || target.name;
  const encounterRate = data.runs > 0 ? ((data.encounters / data.runs) * 100).toFixed(2) : "0.00";
  const wins = Math.max(0, data.encounters - data.defeats);
  const treasureRate = wins > 0 ? ((data.treasureCount / wins) * 100).toFixed(1) : "0.0";
  const luckyRate = wins > 0 ? ((data.luckyResultCount / wins) * 100).toFixed(1) : "0.0";
  const avgStreak =
    data.history.length > 0
      ? (data.history.reduce((s, r) => s + r.streakBefore, 0) / data.history.length).toFixed(1)
      : "—";

  const embed = new EmbedBuilder()
    .setColor(0x09090b)
    .setTitle(`${displayName} · EX 周回計數器`)
    .setDescription(`分類：**${target.category}** · 網頁端與 Discord 雲端即時同步`)
    .addFields(
      {
        name: "連續未出場數",
        value: `**${data.currentStreak}** 場（總場數 ${data.runs} 場）`,
        inline: true,
      },
      {
        name: "累計運氣",
        value: `**${data.luck} / 99**\n\`${renderProgressBar(data.luck, 99)}\``,
        inline: true,
      },
      {
        name: "出現次數 / 出現率",
        value: `**${data.encounters}** 次（${encounterRate}%）`,
        inline: true,
      },
      {
        name: "最快 / 最久出現",
        value: `${data.minStreak ?? "—"} / ${data.maxStreak ?? "—"}（平均 ${avgStreak} 場）`,
        inline: true,
      },
      {
        name: "挑戰失敗",
        value: `${data.defeats} 次`,
        inline: true,
      },
      {
        name: "至寶 / 結算加倍",
        value: `至寶 ${data.treasureCount}（${treasureRate}%）\n加倍 ${data.luckyResultCount}（${luckyRate}%）`,
        inline: true,
      },
    )
    .setFooter({ text: "MNST · mnst.yuluowo.com/tools/ex-counter" })
    .setTimestamp();

  if (target.imageUrl) {
    embed.setThumbnail(target.imageUrl);
  }

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`ex:inc:${ownerDiscordId}:${target.counterId}`)
      .setLabel("周回 1 場")
      .setEmoji("➕")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(`ex:dec:${ownerDiscordId}:${target.counterId}`)
      .setLabel("退回 1 場")
      .setEmoji("➖")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(data.runs === 0),
    new ButtonBuilder()
      .setCustomId(`ex:enc:${ownerDiscordId}:${target.counterId}`)
      .setLabel("記錄 EX 出現")
      .setEmoji("✨")
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setLabel("查看長條圖")
      .setStyle(ButtonStyle.Link)
      .setURL(`${SITE_URL}/tools/ex-counter`),
  );

  return { embeds: [embed], components: [row] };
}
