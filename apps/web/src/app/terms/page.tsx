import { BlurFade } from "@/components/magicui/blur-fade";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { GITHUB_ISSUES_URL, GITHUB_REPO_URL, SITE_URL } from "@/lib/api";
import { buildPageOg } from "@/lib/seo";
import { ExternalLink, FileText, Shield } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

const EFFECTIVE_DATE = "2026 年 12 月 2 日";

export const metadata: Metadata = {
  title: "服務條款（Terms of Service）",
  description:
    "MNST 怪物彈珠繁體中文資料平台、公開 REST API 與配套 Discord Bot 之服務條款與使用規範。",
  alternates: { canonical: `${SITE_URL}/terms` },
  ...buildPageOg({
    path: "/terms",
    title: "服務條款（Terms of Service）",
    subtitle: "適用於 MNST 網站、公開 REST API 與官方配套 Discord Bot 的使用規範與免責聲明。",
    tag: "法律與條款",
  }),
};

const SECTIONS = [
  {
    id: "scope",
    title: "一、適用範圍與同意條款",
    paragraphs: [
      "本服務條款適用於由 MNST 開發與維護的所有相關服務（以下統稱「本服務」），包含但不限於網站（https://mnst.yuluowo.com）、公開 REST API（https://api.mnst.yuluowo.com）以及官方配套 Discord Bot（MonsterStrike）。",
      "當您瀏覽本網站、呼叫本 API、登入 Discord 帳號進行資料同步，或將本 Discord Bot 加入您的伺服器／個人帳號並使用任何指令時，即表示您已閱讀、理解並同意遵守本服務條款以及我們的隱私權政策。",
    ],
  },
  {
    id: "unofficial",
    title: "二、非官方性質與智慧財產權聲明",
    paragraphs: [
      "MNST 為玩家自製之非官方免費工具與開源專案，與《怪物彈珠（Monster Strike）》開發及營運商 MIXI, Inc. 無任何官方合作、授權或從屬關係。",
      "本服務所呈現之遊戲角色名稱、圖片、技能與關卡設定等相關著作權及商標權，均歸屬 MIXI, Inc. 及原權利人所有；公開資料整合來源包含 BiliGame Wiki 與 GameWith，僅供玩家查詢、統計與攻略交流之用。",
      "本服務之網站程式碼、介面設計與自製工具邏輯為開源專案，其授權規範依 GitHub 儲存庫所載為準。",
    ],
  },
  {
    id: "acceptable-use",
    title: "三、使用規範與禁止行為",
    paragraphs: ["您同意以合理且合法的方式使用本服務，並不得從事以下行為："],
    bullets: [
      "對本網站、API 或 Discord Bot 進行惡意高頻請求、分散式阻斷服務（DDoS）攻擊、自動化暴力刷取或任何干擾系統穩定之行為。",
      "嘗試未經授權存取其他使用者的雲端資料、資料庫、伺服器或繞過身分驗證機制。",
      "利用本服務或 Discord Bot 進行違反 Discord 服務條款（Terms of Service）或社群準則（Community Guidelines）之行為。",
      "將本服務之資料或介面包裝為付費商業服務轉售，或冒用本站／官方名義誤導他人。",
    ],
  },
  {
    id: "account-sync",
    title: "四、帳號連結與雲端同步資料",
    paragraphs: [
      "本網站核心查詢與本機紀錄工具均支援免登入使用。若您選擇透過 Discord OAuth2 登入，或在 Discord 中使用個人化指令（如 /ex、/progress），系統將以您的 Discord User ID 儲存您的角色 Box、制霸檢核表與 EX 周回計數資料。",
      "您對自己帳號所進行的操作與資料內容負責。若您希望清除所有雲端紀錄，可隨時於工具內進行重設，或透過 GitHub Issues 聯繫我們協助刪除帳號與相關資料。",
    ],
  },
  {
    id: "disclaimer",
    title: "五、資料準確性與免責聲明",
    paragraphs: [
      "本服務依「現狀（AS IS）」與「現有（AS AVAILABLE）」基礎免費提供。雖然我們致力於透過自動化排程維持圖鑑、破界星墓、EX 關卡與台服降臨時間（UTC+8）的即時與正確性，但不保證資料完全無誤或服務永不中斷。",
      "因遊戲官方臨時維護、活動時程變更、第三方來源結構異動、網路異常或不可抗力因素所致之資料落差或使用中斷，本服務不負擔任何直接或間接損害賠償責任。",
    ],
  },
  {
    id: "termination",
    title: "六、服務變更與終止",
    paragraphs: [
      "我們保留隨時調整、暫停或終止全部或部分功能（包含網站頁面、API 端點與 Discord Bot 指令）之權利，亦得對違反本條款或濫用資源之帳號／伺服器限制存取，恕不另行個別通知。",
    ],
  },
  {
    id: "changes-contact",
    title: "七、條款修訂與聯絡方式",
    paragraphs: [
      "我們可能因應功能擴充或平台規範（如 Discord 開發者政策調整）不定期修訂本服務條款，修訂後將直接公佈於本頁面並更新最後生效日期。若您於條款修訂後繼續使用本服務，即視為同意修訂後之內容。",
      "如對本服務條款有任何疑問、權利主張或濫用檢舉，請透過下方 GitHub Issues 與我們聯繫。",
    ],
  },
] as const;

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <BlurFade delay={0.05}>
        <div className="border-b border-zinc-200 pb-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1">
              <FileText className="h-3.5 w-3.5" />
              服務條款
            </Badge>
            <Badge variant="secondary">最後更新：{EFFECTIVE_DATE}</Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
            MNST 服務條款（Terms of Service）
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
            本條款適用於 MNST 網站、公開 REST API 以及官方配套 Discord Bot（MonsterStrike）。
          </p>
        </div>
      </BlurFade>

      {/* Quick Anchor Bar */}
      <div className="mt-6 flex flex-wrap gap-2">
        {SECTIONS.map((sec) => (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-600 transition-colors hover:border-zinc-400 hover:text-zinc-950"
          >
            {sec.title}
          </a>
        ))}
      </div>

      {/* Main Legal Content */}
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
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Contact & Related Links */}
      <div className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold text-zinc-950">聯絡我們與問題回報</p>
          <p className="mt-1 text-xs text-zinc-600">
            若對條款有任何疑問，或需提出帳號／權利相關申請，請至 GitHub Issues 建立回報單。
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
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950"
          >
            GitHub 儲存庫
          </a>
          <Link
            href="/privacy"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400 hover:text-zinc-950"
          >
            <Shield className="h-3.5 w-3.5" />
            查看隱私權政策
          </Link>
        </div>
      </div>
    </div>
  );
}
