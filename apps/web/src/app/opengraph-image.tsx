import { fetchMonsterCount } from "@/lib/api";
import { OG_SIZE, buildOgFonts, loadBrandIconDataUri } from "@/lib/og";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "MNST — 怪物彈珠圖鑑・多陷阱篩選・台灣時間降臨排程";
export const size = OG_SIZE;
export const contentType = "image/png";

const BADGE = "繁體中文・台服時間 UTC+8";
const FEATURES = ["多陷阱交集篩選", "台灣時間絕級排程", "破界星墓 15 關", "EX 周回計數器"];

export default async function OpenGraphImage() {
  const [monsterCount, iconDataUri] = await Promise.all([
    fetchMonsterCount(),
    loadBrandIconDataUri(),
  ]);

  const title = "怪物彈珠圖鑑與攻略平台";
  const subtitle = `收錄 ${monsterCount.toLocaleString("zh-TW")}+ 隻全形態角色・台灣時間即時排程・Discord 雲端同步`;
  const allText = `MNST mnst.yuluowo.com ${BADGE} ${title} ${subtitle} ${FEATURES.join(" ")}`;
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
      {/* Top brand bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          {iconDataUri ? (
            <img
              src={iconDataUri}
              width={64}
              height={64}
              alt="MNST"
              style={{
                borderRadius: "16px",
                boxShadow: "0 6px 20px rgba(0,0,0,0.12)",
              }}
            />
          ) : null}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "34px", fontWeight: 700, letterSpacing: "0.06em" }}>MNST</span>
            <span style={{ fontSize: "18px", fontWeight: 500, color: "#71717a" }}>
              mnst.yuluowo.com
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "10px 20px",
            borderRadius: "999px",
            backgroundColor: "#09090b",
            color: "#ffffff",
            fontSize: "18px",
            fontWeight: 700,
          }}
        >
          {BADGE}
        </div>
      </div>

      {/* Main headline */}
      <div style={{ display: "flex", flexDirection: "column", gap: "18px", marginTop: "12px" }}>
        <div
          style={{
            fontSize: "62px",
            fontWeight: 700,
            lineHeight: 1.18,
            letterSpacing: "-0.02em",
            color: "#09090b",
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: "26px", fontWeight: 500, color: "#52525b", lineHeight: 1.45 }}>
          {subtitle}
        </div>
      </div>

      {/* Bottom feature pills */}
      <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
        {FEATURES.map((item) => (
          <div
            key={item}
            style={{
              display: "flex",
              alignItems: "center",
              padding: "12px 22px",
              borderRadius: "14px",
              backgroundColor: "#f4f4f5",
              border: "1px solid #e4e4e7",
              fontSize: "20px",
              fontWeight: 700,
              color: "#18181b",
            }}
          >
            {item}
          </div>
        ))}
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts,
    },
  );
}
