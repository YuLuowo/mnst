import { OG_SIZE, buildOgFonts, loadBrandIconDataUri } from "@/lib/og";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "怪物彈珠圖鑑與攻略平台").slice(0, 48);
  const subtitle = (
    searchParams.get("subtitle") || "怪物彈珠圖鑑極速查詢、多陷阱反查、台灣時間絕級排程與攻略工具。"
  ).slice(0, 96);
  const tag = (searchParams.get("tag") || "MNST 攻略工具").slice(0, 24);
  const footerText = "怪物彈珠圖鑑與攻略資料平台";

  const iconDataUri = await loadBrandIconDataUri();
  const allText = `MNST mnst.yuluowo.com ${title} ${subtitle} ${tag} ${footerText}`;
  const fonts = await buildOgFonts(allText);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "56px 64px",
        backgroundColor: "#ffffff",
        backgroundImage: "radial-gradient(#e4e4e7 1.25px, transparent 1.25px)",
        backgroundSize: "28px 28px",
        fontFamily: '"Noto Sans TC", sans-serif',
        color: "#09090b",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          {iconDataUri ? (
            <img
              src={iconDataUri}
              width={58}
              height={58}
              alt="MNST"
              style={{ borderRadius: "14px", boxShadow: "0 4px 16px rgba(0,0,0,0.12)" }}
            />
          ) : null}
          <span style={{ fontSize: "30px", fontWeight: 700, letterSpacing: "0.06em" }}>MNST</span>
        </div>

        <div
          style={{
            display: "flex",
            padding: "10px 22px",
            borderRadius: "999px",
            backgroundColor: "#09090b",
            color: "#ffffff",
            fontSize: "20px",
            fontWeight: 700,
          }}
        >
          {tag}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        <div
          style={{
            fontSize: "60px",
            fontWeight: 700,
            lineHeight: 1.18,
            color: "#09090b",
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: "26px", fontWeight: 500, color: "#52525b", lineHeight: 1.5 }}>
          {subtitle}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: "1px solid #e4e4e7",
          paddingTop: "22px",
          fontSize: "20px",
          fontWeight: 500,
          color: "#71717a",
        }}
      >
        <span>mnst.yuluowo.com</span>
        <span>{footerText}</span>
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts,
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
      },
    },
  );
}
