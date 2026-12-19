import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MNST — 怪物彈珠繁中圖鑑與攻略工具平台",
    short_name: "MNST",
    description:
      "專為繁體中文玩家打造的《怪物彈珠》資料查詢與工具平台：9,300+ 全形態怪物彈珠圖鑑、多陷阱篩選、台灣時間降臨排程、破界星墓與 EX 周回計數器。",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#09090b",
    lang: "zh-TW",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
