export interface AlertPayload {
  pipeline: string;
  status: "FAILED" | "ABORTED";
  message: string;
  details?: Record<string, unknown>;
}

export async function sendDiscordAlert(payload: AlertPayload): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) return;

  const color = payload.status === "ABORTED" ? 0xf59e0b : 0xef4444;
  const fields = Object.entries(payload.details ?? {}).map(([name, value]) => ({
    name,
    value: String(value).slice(0, 1024),
    inline: true,
  }));

  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            title: `[mnst-scraper] ${payload.pipeline} — ${payload.status}`,
            description: payload.message.slice(0, 4000),
            color,
            fields,
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });
  } catch (error) {
    console.error(
      "發送 Discord Webhook 失敗:",
      error instanceof Error ? error.message : String(error),
    );
  }
}
