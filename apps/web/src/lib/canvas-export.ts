"use client";

export interface ProgressCardItem {
  label: string;
  cleared: number;
  luckMax: number;
  total: number;
}

export function downloadProgressCardPng(sections: ProgressCardItem[]): void {
  const width = 1000;
  const height = 220 + sections.length * 105;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Monochrome white editorial background
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Outer crisp border
  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Header
  ctx.fillStyle = "#09090b";
  ctx.fillRect(56, 52, 40, 40);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 20px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("M", 76, 73);

  ctx.textAlign = "left";
  ctx.fillStyle = "#09090b";
  ctx.font = "bold 28px 'Noto Sans TC', system-ui, sans-serif";
  ctx.fillText("MNST 高難度制霸進度表", 112, 68);

  ctx.fillStyle = "#71717a";
  ctx.font = "14px ui-monospace, SFMono-Regular, monospace";
  const today = new Date().toLocaleDateString("zh-TW");
  ctx.fillText(`mnst.yuluowo.com  ·  ${today}`, 112, 95);

  // Divider
  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(56, 126);
  ctx.lineTo(width - 56, 126);
  ctx.stroke();

  // Section bars
  sections.forEach((sec, idx) => {
    const y = 160 + idx * 100;
    const pct = sec.total > 0 ? Math.round((sec.cleared / sec.total) * 100) : 0;

    ctx.fillStyle = "#09090b";
    ctx.font = "bold 20px 'Noto Sans TC', system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(sec.label, 56, y);

    ctx.fillStyle = "#52525b";
    ctx.font = "16px ui-monospace, SFMono-Regular, monospace";
    ctx.textAlign = "right";
    ctx.fillText(
      `已通關 ${sec.cleared}/${sec.total} (${pct}%)  ·  極運 ${sec.luckMax}/${sec.total}`,
      width - 56,
      y,
    );

    // Bar track
    const barY = y + 22;
    const barW = width - 112;
    const barH = 18;
    ctx.fillStyle = "#f4f4f5";
    ctx.fillRect(56, barY, barW, barH);

    // Cleared bar
    ctx.fillStyle = "#09090b";
    ctx.fillRect(56, barY, Math.round((barW * pct) / 100), barH);
  });

  // Footer
  ctx.fillStyle = "#a1a1aa";
  ctx.font = "13px 'Noto Sans TC', system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("由 mnst.yuluowo.com 產生", width - 56, height - 42);

  const link = document.createElement("a");
  link.download = `mnst-progress-${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export interface TeamCardSlot {
  slotLabel: string;
  number: number | null;
  name: string;
  memo: string;
}

export function downloadTeamCardPng(
  questName: string,
  strategyNote: string,
  slots: TeamCardSlot[],
): void {
  const width = 1000;
  const height = 500;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Header
  ctx.fillStyle = "#09090b";
  ctx.fillRect(52, 48, 38, 38);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 18px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("M", 71, 68);

  ctx.textAlign = "left";
  ctx.fillStyle = "#09090b";
  ctx.font = "bold 26px 'Noto Sans TC', system-ui, sans-serif";
  ctx.fillText(questName.trim() || "MNST 隊伍編成", 104, 64);

  ctx.fillStyle = "#71717a";
  ctx.font = "14px ui-monospace, monospace";
  ctx.fillText("mnst.yuluowo.com/team-builder", 104, 88);

  // 4 Slot Cards
  const cardW = 210;
  const cardH = 220;
  const gap = 18;
  const startX = 52;
  const cardY = 128;

  slots.forEach((slot, i) => {
    const x = startX + i * (cardW + gap);
    ctx.fillStyle = "#fafafa";
    ctx.fillRect(x, cardY, cardW, cardH);
    ctx.strokeStyle = "#e4e4e7";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, cardY, cardW, cardH);

    // Slot pill
    ctx.fillStyle = "#09090b";
    ctx.fillRect(x + 14, cardY + 14, 42, 24);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 13px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(slot.slotLabel, x + 35, cardY + 27);

    ctx.textAlign = "left";
    ctx.fillStyle = "#71717a";
    ctx.font = "12px ui-monospace, monospace";
    ctx.fillText(slot.number ? `#${slot.number}` : "未選擇", x + 66, cardY + 27);

    ctx.fillStyle = "#09090b";
    ctx.font = "bold 17px 'Noto Sans TC', system-ui, sans-serif";
    const displayName = slot.name.length > 10 ? `${slot.name.slice(0, 10)}…` : slot.name;
    ctx.fillText(displayName, x + 14, cardY + 76);

    ctx.fillStyle = "#52525b";
    ctx.font = "13px 'Noto Sans TC', system-ui, sans-serif";
    const memo = slot.memo.trim() || "無備註";
    const lines = memo.match(/.{1,13}/g)?.slice(0, 4) ?? [memo];
    lines.forEach((line, li) => {
      ctx.fillText(line, x + 14, cardY + 114 + li * 22);
    });
  });

  // Strategy Note
  ctx.fillStyle = "#71717a";
  ctx.font = "bold 13px 'Noto Sans TC', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("攻略 / 偏方備註：", 52, 382);

  ctx.fillStyle = "#18181b";
  ctx.font = "15px 'Noto Sans TC', system-ui, sans-serif";
  const note = strategyNote.trim() || "（無填寫備註）";
  ctx.fillText(note.slice(0, 62), 52, 410);

  ctx.fillStyle = "#a1a1aa";
  ctx.font = "12px ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.fillText("MNST · mnst.yuluowo.com", width - 52, height - 42);

  const link = document.createElement("a");
  link.download = `mnst-team-${Date.now()}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
