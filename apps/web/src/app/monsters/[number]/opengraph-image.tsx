import { fetchMonsterByNumber } from "@/lib/api";
import { OG_SIZE, buildOgFonts, loadBrandIconDataUri, loadMonsterImageForOg } from "@/lib/og";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "MNST 怪物彈珠圖鑑詳情";
export const size = OG_SIZE;
export const contentType = "image/png";

const ELEMENT_COLORS: Record<string, { bg: string; fg: string }> = {
  火: { bg: "#fef2f2", fg: "#dc2626" },
  水: { bg: "#eff6ff", fg: "#2563eb" },
  木: { bg: "#f0fdf4", fg: "#16a34a" },
  光: { bg: "#fefce8", fg: "#ca8a04" },
  闇: { bg: "#faf5ff", fg: "#9333ea" },
};

export default async function MonsterOpenGraphImage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number: rawNumber } = await params;
  const num = Number.parseInt(rawNumber, 10);
  const monster = Number.isFinite(num) ? await fetchMonsterByNumber(num) : null;

  const name = monster?.name ?? `No.${rawNumber}`;
  const element = monster?.element ?? "";
  const battleType = monster?.battleType ?? "";
  const evolution = monster?.evolution ?? "";
  const abilities = monster?.abilities?.slice(0, 6) ?? [];

  const [iconDataUri, monsterImgDataUri] = await Promise.all([
    loadBrandIconDataUri(),
    loadMonsterImageForOg(monster?.sourceImageUrl),
  ]);

  const badges = [
    element ? `${element}屬性` : "",
    battleType,
    evolution,
    monster?.star ? `★${monster.star}` : "",
  ].filter(Boolean);

  const footerUrl = `mnst.yuluowo.com/monsters/${rawNumber}`;
  const footerText = "查看完整被動技能・SS・降臨排程";
  const allText = `MNST 怪物彈珠圖鑑 對應陷阱： 無主要陷阱 #${rawNumber} ${name} ${badges.join(" ")} ${abilities.join(" ")} ${footerUrl} ${footerText}`;
  const fonts = await buildOgFonts(allText);
  const elemStyle = ELEMENT_COLORS[element] ?? { bg: "#f4f4f5", fg: "#18181b" };

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "52px 60px",
        backgroundColor: "#ffffff",
        backgroundImage: "radial-gradient(#e4e4e7 1.25px, transparent 1.25px)",
        backgroundSize: "28px 28px",
        fontFamily: '"Noto Sans TC", sans-serif',
        color: "#09090b",
      }}
    >
      {/* Top header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          {iconDataUri ? (
            <img
              src={iconDataUri}
              width={50}
              height={50}
              alt="MNST"
              style={{ borderRadius: "12px" }}
            />
          ) : null}
          <span style={{ fontSize: "26px", fontWeight: 700, letterSpacing: "0.06em" }}>
            MNST 怪物彈珠圖鑑
          </span>
        </div>

        <div
          style={{
            display: "flex",
            padding: "8px 20px",
            borderRadius: "999px",
            backgroundColor: "#09090b",
            color: "#ffffff",
            fontSize: "22px",
            fontWeight: 700,
          }}
        >
          #{rawNumber}
        </div>
      </div>

      {/* Center hero: Avatar + Details */}
      <div style={{ display: "flex", alignItems: "center", gap: "42px" }}>
        <div
          style={{
            width: "240px",
            height: "240px",
            borderRadius: "32px",
            border: "2px solid #e4e4e7",
            backgroundColor: "#fafafa",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
            flexShrink: 0,
            boxShadow: "0 12px 32px rgba(0,0,0,0.08)",
          }}
        >
          {monsterImgDataUri ? (
            <img
              src={monsterImgDataUri}
              width={236}
              height={236}
              alt={name}
              style={{ objectFit: "cover" }}
            />
          ) : (
            <span style={{ fontSize: "48px", fontWeight: 700, color: "#a1a1aa" }}>
              #{rawNumber}
            </span>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", flex: 1 }}>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {badges.map((badge, idx) => (
              <div
                key={badge}
                style={{
                  display: "flex",
                  padding: "6px 16px",
                  borderRadius: "999px",
                  backgroundColor: idx === 0 && element ? elemStyle.bg : "#f4f4f5",
                  color: idx === 0 && element ? elemStyle.fg : "#27272a",
                  fontSize: "20px",
                  fontWeight: 700,
                }}
              >
                {badge}
              </div>
            ))}
          </div>

          <div
            style={{
              fontSize: name.length > 12 ? "44px" : "54px",
              fontWeight: 700,
              lineHeight: 1.18,
              color: "#09090b",
            }}
          >
            {name}
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: "19px", fontWeight: 700, color: "#71717a" }}>對應陷阱：</span>
            {abilities.length > 0 ? (
              abilities.map((ab) => (
                <div
                  key={ab}
                  style={{
                    display: "flex",
                    padding: "6px 14px",
                    borderRadius: "10px",
                    backgroundColor: "#18181b",
                    color: "#ffffff",
                    fontSize: "19px",
                    fontWeight: 700,
                  }}
                >
                  {ab}
                </div>
              ))
            ) : (
              <span style={{ fontSize: "20px", fontWeight: 500, color: "#a1a1aa" }}>
                無主要陷阱
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid #e4e4e7",
          paddingTop: "18px",
          fontSize: "19px",
          fontWeight: 500,
          color: "#71717a",
        }}
      >
        <span>{footerUrl}</span>
        <span>{footerText}</span>
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts,
    },
  );
}
