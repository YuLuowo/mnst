import { BotCommandsShowcase } from "@/components/bot/bot-commands-showcase";
import { BlurFade } from "@/components/magicui/blur-fade";
import { DotPattern } from "@/components/magicui/dot-pattern";
import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DISCORD_BOT_GUILD_INVITE_URL,
  DISCORD_BOT_USER_INSTALL_URL,
  GITHUB_ISSUES_URL,
  SITE_URL,
} from "@/lib/api";
import { buildPageOg, buildSoftwareAppJsonLd } from "@/lib/seo";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Cloud,
  ExternalLink,
  HelpCircle,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Terminal,
  UserPlus,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "怪物彈珠 Discord Bot｜使用教學・指令介紹與邀請連結",
  description:
    "將 MNST 怪物彈珠 Discord Bot 邀請至你的伺服器或個人帳號：提供 /ex 周回計數器、/monster 圖鑑快查、/search 多陷阱篩選、/schedule 台服降臨排程與 /progress 個人進度查詢。",
  alternates: { canonical: `${SITE_URL}/bot` },
  ...buildPageOg({
    path: "/bot",
    title: "MNST Discord Bot 指令教學與邀請",
    subtitle:
      "一鍵邀請至 Discord 伺服器：支援 /ex 計數按鈕、多陷阱反查、台服降臨排程與網頁雲端雙向同步。",
    tag: "Discord Bot",
  }),
};

const QUICK_STEPS = [
  {
    step: "01",
    title: "邀請機器人加入伺服器或個人帳號",
    description:
      "點擊上方「邀請至我的伺服器」將 MonsterStrike Bot 加入你的群組；若想在私訊或其他伺服器使用，也可選擇「新增至個人帳號（User Install）」。",
  },
  {
    step: "02",
    title: "在聊天室輸入 / 立即查詢資料",
    description:
      "免登入即可直接使用 /monster、/search、/schedule 查詢 9,300+ 隻全形態怪物彈珠圖鑑、多陷阱適正角與台服時間絕級降臨倒數。",
  },
  {
    step: "03",
    title: "登入網頁版享受跨裝置雲端同步",
    description:
      "點擊網站右上角「Discord 登入」後，你在 Discord 用 /ex 按鈕記錄的周回數與 EX 出現紀錄，會即時同步到網頁版長條圖與檢核表。",
  },
] as const;

const PERMISSIONS_INFO = [
  {
    title: "檢視頻道與傳送訊息",
    detail: "僅用於回應你主動觸發的 Slash Command 與按鈕互動卡片。",
  },
  {
    title: "嵌入連結（Embed Links）",
    detail: "顯示怪物大頭像、屬性資訊、進度條與降臨排程卡片。",
  },
  {
    title: "零讀取聊天紀錄權限",
    detail: "未啟用 Message Content Intent，絕不讀取、監聽或儲存任何一般對話訊息。",
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "邀請後輸入 / 看不到指令怎麼辦？",
    a: "請確認邀請時保留「applications.commands」權限，並重新啟動 Discord 或按 Ctrl / Cmd + R 重新整理客戶端快取。",
  },
  {
    q: "使用 /ex 或 /progress 需要先在網站登入嗎？",
    a: "使用 /ex 時機器人會自動以你的 Discord ID 建立雲端紀錄，之後隨時到網站右上角按「Discord 登入」就會立刻看到所有歷史資料；/progress 則會讀取你在網站 /checker 勾選的破界星墓與 Box 進度。",
  },
  {
    q: "機器人會不會偷看我伺服器裡的聊天訊息？",
    a: "完全不會。本機器人僅申請最基本的 Guilds Intent，沒有開啟 Message Content Intent，Discord 官方層級就不會把一般聊天內容傳送給本機器人。",
  },
  {
    q: "遇到 Bug、漏資料或有功能建議要怎麼回報？",
    a: "歡迎直接前往 GitHub Issues 回報，附上截圖或角色名稱即可。",
  },
] as const;

export default function DiscordBotPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildSoftwareAppJsonLd({
        name: "MNST 怪物彈珠 Discord Bot",
        description:
          "專為繁體中文《怪物彈珠》玩家打造的 Discord Bot，提供 EX 周回計數器、圖鑑快查、多陷阱反查、台服絕級排程與網頁雲端同步。",
        path: "/bot",
      }),
      {
        "@type": "FAQPage",
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="bg-white">
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Structured SoftwareApplication + FAQ JSON-LD
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-zinc-200">
        <DotPattern className="[mask-image:radial-gradient(620px_circle_at_center,white,transparent)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <BlurFade delay={0.05}>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="bg-white px-2.5 py-1 text-xs text-zinc-700">
                    <Bot className="mr-1 h-3.5 w-3.5" />
                    官方配套 Discord Bot
                  </Badge>
                  <Badge variant="secondary" className="px-2.5 py-1 text-xs">
                    Slash Commands・零訊息監聽
                  </Badge>
                </div>
              </BlurFade>

              <BlurFade delay={0.1}>
                <h1 className="text-3xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
                  把怪物彈珠圖鑑與 EX 計數器帶進 Discord
                </h1>
              </BlurFade>

              <BlurFade delay={0.15}>
                <p className="mt-4 text-sm leading-relaxed text-zinc-600 sm:text-base">
                  免切換瀏覽器，直接在群組或私訊用 Slash
                  指令反查多陷阱角色、查看台灣伺服器時間絕級排程，並透過互動按鈕即時累積 EX
                  周回次數，與 MNST 網頁版雲端雙向同步。
                </p>
              </BlurFade>

              <BlurFade delay={0.2}>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href={DISCORD_BOT_GUILD_INVITE_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#5865F2] px-5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#4752C4] active:scale-[0.99]"
                  >
                    <Plus className="h-4 w-4" />
                    邀請至我的伺服器
                    <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                  </a>

                  <a
                    href={DISCORD_BOT_USER_INSTALL_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-zinc-300 bg-white px-4 text-sm font-semibold text-zinc-900 shadow-2xs transition-colors hover:border-zinc-400 hover:bg-zinc-50"
                  >
                    <UserPlus className="h-4 w-4" />
                    新增至個人帳號
                  </a>

                  <Button asChild variant="ghost" className="h-11 rounded-xl px-4 text-sm">
                    <Link href="/tools/ex-counter">
                      前往網頁版 EX 計數器
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </BlurFade>
            </div>

            {/* Right Identity Card */}
            <BlurFade delay={0.2} className="w-full max-w-sm shrink-0">
              <SpotlightCard className="p-6">
                <div className="flex items-center gap-3.5">
                  <img
                    src="/icon.png"
                    alt="MNST Discord Bot"
                    className="h-14 w-14 rounded-2xl object-cover shadow-xs ring-1 ring-black/5"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="text-base font-bold text-zinc-950">MonsterStrike</p>
                      <span className="rounded bg-[#5865F2] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        APP
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">MNST 怪物彈珠圖鑑與攻略機器人</p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-2.5">
                    <p className="font-mono text-lg font-bold text-zinc-950">5</p>
                    <p className="text-[11px] text-zinc-500">Slash 指令</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-2.5">
                    <p className="font-mono text-lg font-bold text-zinc-950">UTC+8</p>
                    <p className="text-[11px] text-zinc-500">台服排程</p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-2.5">
                    <p className="font-mono text-lg font-bold text-zinc-950">即時</p>
                    <p className="text-[11px] text-zinc-500">雲端同步</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>僅需最小必要權限，絕不讀取一般聊天訊息</span>
                </div>
              </SpotlightCard>
            </BlurFade>
          </div>
        </div>
      </section>

      {/* 3-Step Quick Start */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="mb-6">
          <h2 className="text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
            三步驟快速上手
          </h2>
          <p className="mt-1.5 text-sm text-zinc-500">不到一分鐘即可完成邀請並串聯網站個人進度。</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {QUICK_STEPS.map((item) => (
            <SpotlightCard key={item.step} className="p-6">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-950 font-mono text-xs font-bold text-white">
                {item.step}
              </span>
              <h3 className="mt-4 text-base font-bold text-zinc-950">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{item.description}</p>
            </SpotlightCard>
          ))}
        </div>
      </section>

      {/* Interactive Command Guide */}
      <section className="border-y border-zinc-200 bg-zinc-50/50">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl">
                <Terminal className="h-5 w-5" />
                Slash 指令完整教學
              </h2>
              <p className="mt-1.5 text-sm text-zinc-500">
                點擊下方分頁切換查看每個指令的參數說明與 Discord 實際顯示示意。
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <RefreshCw className="h-3.5 w-3.5" />
              支援自動補全與互動按鈕
            </div>
          </div>

          <BotCommandsShowcase />
        </div>
      </section>

      {/* Permissions & Privacy Trust Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <SpotlightCard className="p-6">
            <div className="flex items-center gap-2 text-zinc-950">
              <Lock className="h-5 w-5" />
              <h2 className="text-lg font-bold">權限與隱私透明說明</h2>
            </div>
            <p className="mt-2 text-sm text-zinc-600">
              MNST Discord Bot 嚴格遵守最小權限原則，完全符合 Discord 應用程式規範：
            </p>
            <ul className="mt-4 space-y-3">
              {PERMISSIONS_INFO.map((item) => (
                <li key={item.title} className="flex items-start gap-2.5 text-sm">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-semibold text-zinc-900">{item.title}</p>
                    <p className="text-xs leading-relaxed text-zinc-500">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-3 border-t border-zinc-100 pt-4 text-xs">
              <Link
                href="/privacy"
                className="font-medium text-zinc-900 underline underline-offset-4"
              >
                閱讀完整隱私權政策
              </Link>
              <Link
                href="/terms"
                className="font-medium text-zinc-900 underline underline-offset-4"
              >
                閱讀服務條款
              </Link>
            </div>
          </SpotlightCard>

          <SpotlightCard className="p-6">
            <div className="flex items-center gap-2 text-zinc-950">
              <Cloud className="h-5 w-5" />
              <h2 className="text-lg font-bold">網頁版 ↔ Bot 雙向同步機制</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              網站與 Discord Bot 共用同一套加密連線的雲端資料庫，以你的 Discord User ID
              作為唯一識別：
            </p>
            <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-zinc-600">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <p className="font-semibold text-zinc-900">在 Discord 打一場、按一下 +1</p>
                <p className="mt-0.5">
                  立即寫入雲端，回到網頁版 /tools/ex-counter
                  切換分頁或重整就會看到最新場數與長條圖。
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                <p className="font-semibold text-zinc-900">在網頁更新星墓通關或 Box</p>
                <p className="mt-0.5">
                  回到群組輸入 /progress 就能馬上秀出你的最新破界星墓與 EX 制霸進度條。
                </p>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-t border-zinc-200 bg-zinc-50/40">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="mb-6 flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-zinc-950" />
            <h2 className="text-xl font-bold tracking-tight text-zinc-950">常見問題</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {FAQ_ITEMS.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs"
              >
                <h3 className="text-sm font-bold text-zinc-950">{item.q}</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-600">{item.a}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <p className="text-base font-bold text-zinc-950">
                準備好在伺服器使用 MNST Bot 了嗎？
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                有任何指令建議或異常回報，歡迎直接於 GitHub Issues 留言。
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={DISCORD_BOT_GUILD_INVITE_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#5865F2] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#4752C4]"
              >
                <Plus className="h-3.5 w-3.5" />
                邀請至伺服器
              </a>
              <a
                href={GITHUB_ISSUES_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950"
              >
                問題回報（GitHub Issues）
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
