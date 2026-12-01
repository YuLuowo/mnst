import { Client, Events, GatewayIntentBits, MessageFlags } from "discord.js";
import { config } from "dotenv";
import { handleExButton, handleExModal } from "./commands/ex.js";
import { commandMap } from "./commands/index.js";
import { handleSearchButton } from "./commands/search.js";
import { closeBotDb } from "./lib/db.js";

config({ path: "../../.env" });
config();

const token = process.env.DISCORD_BOT_TOKEN;
if (!token) {
  console.error("缺少 DISCORD_BOT_TOKEN，請先於 .env 中設定後再啟動機器人。");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

client.once(Events.ClientReady, (readyClient) => {
  console.log(
    `[mnst-bot] 已上線：${readyClient.user.tag}（服務 ${readyClient.guilds.cache.size} 個伺服器）`,
  );
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isAutocomplete()) {
      const cmd = commandMap.get(interaction.commandName);
      if (cmd && "autocomplete" in cmd && typeof cmd.autocomplete === "function") {
        await cmd.autocomplete(interaction);
      }
      return;
    }

    if (interaction.isChatInputCommand()) {
      const cmd = commandMap.get(interaction.commandName);
      if (!cmd) return;
      await cmd.execute(interaction);
      return;
    }

    if (interaction.isButton()) {
      if (interaction.customId.startsWith("ex:")) {
        await handleExButton(interaction);
      } else if (interaction.customId.startsWith("srch:")) {
        await handleSearchButton(interaction);
      }
      return;
    }

    if (interaction.isModalSubmit()) {
      if (interaction.customId.startsWith("ex_modal:")) {
        await handleExModal(interaction);
      }
    }
  } catch (error) {
    console.error("[mnst-bot] Interaction 處理錯誤:", error);
    if (interaction.isRepliable()) {
      const msg = {
        content: "執行指令時發生錯誤，請稍後再試。",
        flags: MessageFlags.Ephemeral,
      } as const;
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(msg).catch(() => {});
      } else {
        await interaction.reply(msg).catch(() => {});
      }
    }
  }
});

async function shutdown(signal: string) {
  console.log(`[mnst-bot] 收到 ${signal}，正在關閉連線...`);
  client.destroy();
  await closeBotDb();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

void client.login(token);
