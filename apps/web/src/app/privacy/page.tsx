import { BlurFade } from "@/components/magicui/blur-fade";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { GITHUB_ISSUES_URL, SITE_URL } from "@/lib/api";
import { buildPageOg } from "@/lib/seo";
import { Bot, ExternalLink, FileText, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

const EFFECTIVE_DATE = "2026 年 12 月 2 日";

export const metadata: Metadata = {
  title: "隱私權政策（Privacy Policy）",
  description:
    "說明 MNST 怪物彈珠資料平台與配套 Discord Bot 如何蒐集、使用、保護與刪除使用者資料，以及 Cookie 與零聊天監聽承諾。",
  alternates: { canonical: `${SITE_URL}/privacy` },
  ...buildPageOg({
    path: "/privacy",
    title: "隱私權政策（Privacy Policy）",
    subtitle: "透明說明網站本機儲存、Discord OAuth2 登入、Bot 零訊息讀取原則與資料刪除方式。",
    tag: "隱私保護",
  }),
};

const DATA_SUMMARY = [
  {
    label: "未登入瀏覽網站",
    detail: "檢核表、角色 Box 與 EX 計數資料僅存於您的瀏覽器本機 localStorage，不上傳至伺服器。",
  },
  {
    label: "Discord OAuth2 登入",
    detail:
      "僅讀取 identify 基本資訊（Discord User ID、顯示名稱、帳號名、頭像），不索取信箱與伺服器清單。",
  },
  {
    label: "Discord Bot 互動",
    detail: "未啟用 Message Content Intent，絕不讀取、監聽或記錄頻道內任何一般聊天訊息。",
  },
] as const;

const SECTIONS = [
  {
    id: "collect",
    title: "一、我們蒐集的資料類型",
    paragraphs: ["MNST 遵循「資料最小化」原則，僅蒐集提供雲端同步與機器人功能所必須的資訊："],
    bullets: [
      "Discord 帳號基本識別資訊：當您於網站透過 Discord OAuth2 登入，或在 Discord 主動使用個人化指令（如 /ex、/progress）時，我們會儲存您的 Discord User ID、顯示名稱（Global Name）、使用者名稱（Username）與頭像 URL。",
      "使用者主動建立的遊戲進度資料：包含您自行勾選的所持角色 Box、破界星墓與 EX 制霸檢核表紀錄、EX 周回計數與出現統計，以及您選擇儲存的隊伍編成。",
      "基本系統與錯誤日誌：為維持 API 與 Bot 穩定運作，基礎設施可能暫存必要的連線錯誤日誌，但不會包含您的私人對話內容。",
    ],
  },
  {
    id: "bot-privacy",
    title: "二、Discord Bot 資料處理與零聊天監聽聲明",
    paragraphs: [
      "MNST 官方配套 Discord Bot（MonsterStrike）僅向 Discord 申請最基本的 Guilds Intent，未啟用任何特權意圖（Privileged Intents，包含 Message Content、Server Members 與 Presence）。",
      "這代表本機器人僅在您明確觸發 Slash Command（如 /monster、/search、/schedule、/ex、/progress）、點擊互動按鈕或提交 Modal 表單時，接收該次互動的必要參數，絕不會讀取、掃描、分析或儲存您伺服器或私訊中的一般聊天內容。",
    ],
  },
  {
    id: "purpose",
    title: "三、資料使用目的與第三方服務",
    paragraphs: ["我們蒐集的資料僅用於："],
    bullets: [
      "在您的不同裝置之間，以及 MNST 網站與 Discord Bot 之間雙向同步您的遊戲進度與 EX 周回紀錄。",
      "驗證登入身分、維持登入狀態並防止惡意濫用。",
    ],
    extra:
      "我們絕不將您的個人資料販售、出租或提供給任何廣告商或資料仲介。本服務使用下列受信任之雲端基礎設施託管與提供連線：Vercel（前端託管）、Railway（API 與 Discord Bot 託管）、Supabase（PostgreSQL 資料庫）及 Cloudflare（DNS 與圖片 CDN）。",
  },
  {
    id: "cookies",
    title: "四、Cookie 與本機儲存（localStorage）",
    paragraphs: [
      "本網站僅在您主動登入 Discord 時寫入一枚必要之 HttpOnly 安全驗證 Cookie（用於維持跨站 API 登入狀態），不使用第三方廣告追蹤 Cookie 或跨站行銷像素。",
      "此外，為讓免登入訪客也能順暢使用攻略工具，網站會使用瀏覽器本機 localStorage 保存您的離線 Box、檢核表與 EX 計數暫存；您可隨時透過瀏覽器設定清除這些本機資料。",
    ],
  },
  {
    id: "retention-deletion",
    title: "五、資料保存期間與刪除權利",
    paragraphs: ["您的雲端進度資料將保存至您主動刪除或申請帳號移除為止。您隨時擁有以下權利："],
    bullets: [
      "於網站 EX 計數器與檢核表內即時重設或清除各項進度紀錄。",
      "隨時透過網站右上角選單登出，並可至 Discord 帳號設定的「已授權的應用程式」中撤銷對 MNST 的存取授權。",
      "透過 GitHub Issues 提交資料查詢、匯出或「永久刪除帳號與所有雲端資料」申請，我們將於驗證身分後儘速完成刪除。",
    ],
  },
  {
    id: "updates-contact",
    title: "六、政策更新與聯絡管道",
    paragraphs: [
      "若本服務新增功能或調整資料處理方式，我們會同步更新本隱私權政策並標註最新生效日期。若您對隱私保護有任何疑問或資料刪除需求，請透過下方 GitHub Issues 與我們聯繫。",
    ],
  },
] as const;

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <BlurFade delay={0.05}>
        <div className="border-b border-zinc-200 pb-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              隱私權政策
            </Badge>
            <Badge variant="secondary">最後更新：{EFFECTIVE_DATE}</Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            MNST 隱私權政策（Privacy Policy）
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
            我們重視您的隱私。本政策清楚說明 MNST 網站、公開 API 與配套 Discord Bot
            如何蒐集、使用並保護您的資料。
          </p>
        </div>
      </BlurFade>

      {/* At-a-Glance Summary */}
      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {DATA_SUMMARY.map((item) => (
          <div key={item.label} className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4">
            <p className="text-xs font-bold text-zinc-950">{item.label}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">{item.detail}</p>
          </div>
        ))}
      </div>

      {/* Main Sections */}
      <div className="mt-8 space-y-6">
        {SECTIONS.map((sec) => (
          <Card key={sec.id} id={sec.id} className="scroll-mt-24 border-zinc-200/90 shadow-2xs">
            <CardContent className="p-6">
              <h2 className="text-base font-bold text-zinc-950 sm:text-lg">{sec.title}</h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-zinc-600">
                {sec.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {"bullets" in sec && sec.bullets ? (
                  <ul className="list-disc space-y-1.5 pl-5 text-zinc-600">
                    {sec.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
                {"extra" in sec && sec.extra ? <p>{sec.extra}</p> : null}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Footer Contact Box */}
      <div className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold text-zinc-950">隱私問題與資料刪除申請</p>
          <p className="mt-1 text-xs text-zinc-600">
            如需詢問資料處理細節或申請永久刪除帳號與雲端紀錄，請透過 GitHub Issues 聯繫我們。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={GITHUB_ISSUES_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
          >
            前往 GitHub Issues
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <Link
            href="/terms"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950"
          >
            <FileText className="h-3.5 w-3.5" />
            查看服務條款
          </Link>
          <Link
            href="/bot"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950"
          >
            <Bot className="h-3.5 w-3.5" />
            Discord Bot 教學
          </Link>
        </div>
      </div>
    </div>
  );
}
