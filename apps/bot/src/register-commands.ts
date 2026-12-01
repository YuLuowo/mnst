import { REST, Routes } from "discord.js";
import { config } from "dotenv";
import { allCommands } from "./commands/index.js";

config({ path: "../../.env" });
config();

const token = process.env.DISCORD_BOT_TOKEN;
const clientId = process.env.DISCORD_CLIENT_ID;
const guildId = process.env.DISCORD_GUILD_ID;

if (!token || !clientId) {
  console.error("缺少 DISCORD_BOT_TOKEN 或 DISCORD_CLIENT_ID，請先填入 .env");
  process.exit(1);
}

const rest = new REST({ version: "10" }).setToken(token);
const body = allCommands.map((cmd) => cmd.data.toJSON());

async function main() {
  if (guildId) {
    console.log(`正在註冊 ${body.length} 個 Slash Commands 至測試伺服器 (${guildId})...`);
    await rest.put(Routes.applicationGuildCommands(clientId!, guildId), { body });
    console.log("伺服器指令註冊完成（即時生效）！");
  } else {
    console.log(`正在註冊 ${body.length} 個全域 Slash Commands...`);
    await rest.put(Routes.applicationCommands(clientId!), { body });
    console.log("全域指令註冊完成！");
  }
}

void main().catch((err) => {
  console.error("註冊指令失敗:", err);
  process.exit(1);
});
