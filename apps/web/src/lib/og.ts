import { readFile } from "node:fs/promises";
import path from "node:path";

export const OG_SIZE = {
  width: 1200,
  height: 630,
};

let cachedIconDataUri: string | null = null;

/**
 * 讀取 public/icon.png 並轉為 data URI，供 next/og ImageResponse 內嵌
 */
export async function loadBrandIconDataUri(): Promise<string | null> {
  if (cachedIconDataUri) return cachedIconDataUri;
  const candidates = [
    path.join(process.cwd(), "public", "icon.png"),
    path.join(process.cwd(), "apps", "web", "public", "icon.png"),
  ];
  for (const filePath of candidates) {
    try {
      const buf = await readFile(filePath);
      cachedIconDataUri = `data:image/png;base64,${buf.toString("base64")}`;
      return cachedIconDataUri;
    } catch {
      // try next path
    }
  }
  return null;
}

/**
 * 透過 Google Fonts 動態下載僅包含頁面文字的 Noto Sans TC .ttf 子集（約 15~40KB）
 * Satori 支援 ttf/otf/woff，因此透過舊版 Safari UA 取得 .ttf URL
 */
export async function loadNotoSansTcFont(
  text: string,
  weight: 500 | 700 = 700,
): Promise<ArrayBuffer | null> {
  const uniqueChars = Array.from(new Set(text.replace(/\s+/g, " "))).join("");
  if (!uniqueChars) return null;

  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@${weight}&text=${encodeURIComponent(uniqueChars)}`;
    const cssRes = await fetch(cssUrl, {
      headers: {
        // Legacy Safari UA makes Google Fonts serve .ttf compatible with Satori
        "User-Agent":
          "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
      },
      next: { revalidate: 86400 },
    });
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const match = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/);
    const fontUrl = match?.[1]?.replace(/^['"]|['"]$/g, "");
    if (!fontUrl) return null;

    const fontRes = await fetch(fontUrl, { next: { revalidate: 86400 } });
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

/**
 * 將外部角色圖片（優先 PNG / JPEG，因 Satori 不支援 WebP）轉為 data URI
 */
export async function loadMonsterImageForOg(
  sourceImageUrl: string | null | undefined,
): Promise<string | null> {
  if (!sourceImageUrl) return null;
  try {
    const res = await fetch(sourceImageUrl, {
      next: { revalidate: 86400 },
      headers: { Accept: "image/png,image/jpeg,image/*;q=0.8" },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") ?? "";
    if (
      !contentType.includes("png") &&
      !contentType.includes("jpeg") &&
      !contentType.includes("jpg")
    ) {
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${contentType.split(";")[0]};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function buildOgFonts(text: string) {
  const [bold, medium] = await Promise.all([
    loadNotoSansTcFont(text, 700),
    loadNotoSansTcFont(text, 500),
  ]);

  const fonts: Array<{
    name: string;
    data: ArrayBuffer;
    weight: 500 | 700;
    style: "normal";
  }> = [];

  if (bold) {
    fonts.push({ name: "Noto Sans TC", data: bold, weight: 700, style: "normal" });
  }
  if (medium) {
    fonts.push({ name: "Noto Sans TC", data: medium, weight: 500, style: "normal" });
  }
  return fonts;
}
