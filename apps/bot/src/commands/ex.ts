import {
  ActionRowBuilder,
  type AutocompleteInteraction,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
  MessageFlags,
  ModalBuilder,
  type ModalSubmitInteraction,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
} from "discord.js";
import { buildExCounterMessage } from "../lib/embeds.js";
import {
  ensureUserByDiscord,
  getExCounter,
  listExTargets,
  mutateExRun,
  recordExEncounter,
  resolveExTarget,
} from "../lib/ex-service.js";

export const exCommand = {
  data: new SlashCommandBuilder()
    .setName("ex")
    .setDescription("開啟 EX 周回計數器卡片（支援按鈕計數並同步網頁端）")
    .addStringOption((opt) =>
      opt
        .setName("quest")
        .setDescription("選擇 EX 關卡或自訂計數器")
        .setRequired(true)
        .setAutocomplete(true),
    ),

  async autocomplete(interaction: AutocompleteInteraction) {
    const focused = interaction.options.getFocused().trim().toLowerCase();
    const targets = await listExTargets();
    const filtered = targets
      .filter(
        (t) =>
          !focused ||
          t.name.toLowerCase().includes(focused) ||
          t.category.toLowerCase().includes(focused) ||
          t.counterId.toLowerCase().includes(focused),
      )
      .slice(0, 25);

    await interaction.respond(
      filtered.map((t) => ({
        name: `[${t.category}] ${t.name}${t.monsterNumber ? ` (#${t.monsterNumber})` : ""}`.slice(
          0,
          100,
        ),
        value: t.counterId,
      })),
    );
  },

  async execute(interaction: ChatInputCommandInteraction) {
    const counterId = interaction.options.getString("quest", true);
    const target = await resolveExTarget(counterId);
    if (!target) {
      await interaction.reply({
        content: "找不到該 EX 關卡，請從自動補全清單中選擇。",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply();
    const userId = await ensureUserByDiscord(interaction.user);
    const data = await getExCounter(userId, counterId);
    await interaction.editReply(buildExCounterMessage(target, data, interaction.user.id));
  },
};

export async function handleExButton(interaction: ButtonInteraction): Promise<void> {
  // customId format: ex:<action>:<ownerDiscordId>:<counterId>
  const parts = interaction.customId.split(":");
  const action = parts[1];
  const ownerDiscordId = parts[2];
  const counterId = parts.slice(3).join(":");

  if (!action || !ownerDiscordId || !counterId) return;

  if (interaction.user.id !== ownerDiscordId) {
    await interaction.reply({
      content: "這張計數器卡片屬於其他玩家，請自行使用 `/ex` 開啟你的計數器！",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const target = await resolveExTarget(counterId);
  if (!target) {
    await interaction.reply({ content: "找不到該 EX 關卡資料。", flags: MessageFlags.Ephemeral });
    return;
  }

  if (action === "enc") {
    const modal = new ModalBuilder()
      .setCustomId(`ex_modal:${ownerDiscordId}:${counterId}`)
      .setTitle(`記錄 EX 出現 — ${target.name}`.slice(0, 45));

    const dropsInput = new TextInputBuilder()
      .setCustomId("drops")
      .setLabel("掉落體數（填 0 代表挑戰失敗）")
      .setStyle(TextInputStyle.Short)
      .setValue("2")
      .setRequired(true);

    const treasureInput = new TextInputBuilder()
      .setCustomId("treasure")
      .setLabel("是否發動至寶？（輸入 y / n）")
      .setStyle(TextInputStyle.Short)
      .setValue("n")
      .setRequired(false);

    const luckyInput = new TextInputBuilder()
      .setCustomId("lucky")
      .setLabel("是否結算加倍？（輸入 y / n）")
      .setStyle(TextInputStyle.Short)
      .setValue("n")
      .setRequired(false);

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(dropsInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(treasureInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(luckyInput),
    );

    await interaction.showModal(modal);
    return;
  }

  await interaction.deferUpdate();
  const userId = await ensureUserByDiscord(interaction.user);
  const updated =
    action === "inc"
      ? await mutateExRun(userId, counterId, 1)
      : await mutateExRun(userId, counterId, -1);

  await interaction.editReply(buildExCounterMessage(target, updated, ownerDiscordId));
}

function parseBoolFlag(raw: string): boolean {
  const normalized = raw.trim().toLowerCase();
  return ["y", "yes", "1", "true", "是", "有"].includes(normalized);
}

export async function handleExModal(interaction: ModalSubmitInteraction): Promise<void> {
  // customId format: ex_modal:<ownerDiscordId>:<counterId>
  const parts = interaction.customId.split(":");
  const ownerDiscordId = parts[1];
  const counterId = parts.slice(2).join(":");

  if (!ownerDiscordId || !counterId || interaction.user.id !== ownerDiscordId) {
    await interaction.reply({ content: "無權限操作此表單。", flags: MessageFlags.Ephemeral });
    return;
  }

  const target = await resolveExTarget(counterId);
  if (!target) {
    await interaction.reply({ content: "找不到該 EX 關卡資料。", flags: MessageFlags.Ephemeral });
    return;
  }

  const rawDrops = interaction.fields.getTextInputValue("drops").trim();
  const drops = Number.parseInt(rawDrops, 10);
  if (!Number.isFinite(drops) || drops < 0 || drops > 99) {
    await interaction.reply({
      content: "掉落體數請輸入 0～99 之間的整數。",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const treasure = parseBoolFlag(interaction.fields.getTextInputValue("treasure"));
  const luckyResult = parseBoolFlag(interaction.fields.getTextInputValue("lucky"));

  await interaction.deferUpdate();
  const userId = await ensureUserByDiscord(interaction.user);
  const updated = await recordExEncounter(userId, counterId, { drops, treasure, luckyResult });
  await interaction.editReply(buildExCounterMessage(target, updated, ownerDiscordId));
}
