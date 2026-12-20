import { AuthProvider } from "@/components/auth/auth-provider";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SITE_URL } from "@/lib/api";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type * as React from "react";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "怪物彈珠圖鑑｜繁中角色查詢・多陷阱篩選・降臨排程 - MNST",
    template: "%s - MNST",
  },
  description:
    "怪物彈珠圖鑑與繁體中文攻略工具平台：收錄 9,300+ 隻全形態怪物彈珠角色立繪、數值、友情技、SS 倍率、多陷阱篩選、台服 UTC+8 絕級降臨排程、破界星墓與 EX 周回計數器。",
  keywords: [
    "怪物彈珠",
    "怪物彈珠圖鑑",
    "怪物彈珠 圖鑑",
    "怪物彈珠角色查詢",
    "Monster Strike",
    "怪物彈珠陷阱篩選",
    "怪物彈珠降臨時間",
    "怪物彈珠絕級一覽",
    "怪物彈珠 EX 計數器",
    "破界星墓",
    "天魔的孤城",
    "禁忌之獄",
    "EX關卡",
    "MNST",
  ],
  openGraph: {
    type: "website",
    locale: "zh_TW",
    url: SITE_URL,
    siteName: "MNST 怪物彈珠圖鑑",
    title: "怪物彈珠圖鑑｜繁中角色查詢・多陷阱篩選・降臨排程 - MNST",
    description:
      "怪物彈珠圖鑑極速查詢：收錄全形態角色立繪與技能數值、多陷阱反查、台灣時間絕級降臨排程與破界星墓/EX 關卡總覽。",
  },
  twitter: {
    card: "summary_large_image",
    title: "怪物彈珠圖鑑｜繁中角色查詢・多陷阱篩選 - MNST",
    description: "怪物彈珠圖鑑查詢、多陷阱篩選、台灣時間即時降臨排程與高難度攻略總覽。",
  },
  alternates: {
    canonical: SITE_URL,
  },
  icons: {
    icon: [{ url: "/icon.png", type: "image/png", sizes: "512x512" }],
    apple: [{ url: "/icon.png", type: "image/png", sizes: "512x512" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "MNST 怪物彈珠圖鑑",
        alternateName: ["mnst", "怪物彈珠圖鑑", "怪物彈珠繁中工具站"],
        url: SITE_URL,
        inLanguage: "zh-TW",
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/monsters?searched=1&q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        name: "MNST 怪物彈珠資料平台",
        url: SITE_URL,
        logo: `${SITE_URL}/icon.png`,
      },
    ],
  };

  return (
    <html lang="zh-TW" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen bg-white text-zinc-950 antialiased">
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Static JSON-LD for SEO/GEO
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <AuthProvider>
          <div className="flex min-h-screen flex-col">
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
