"use client";

import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, CalendarClock, CheckSquare, Search, Sparkles, Terminal } from "lucide-react";

interface CommandOption {
  name: string;
  required: boolean;
  description: string;
}

interface CommandDoc {
  id: string;
  command: string;
  title: string;
  badge: string;
  syncNote: string;
  summary: string;
  example: string;
  options: CommandOption[];
  tips: string[];
  preview: {
    embedColor: string;
    embedTitle: string;
    embedDescription: string;
    fields: Array<{ name: string; value: string; inline?: boolean }>;
    buttons?: Array<{ label: string; style: "primary" | "secondary" | "success" | "link" }>;
  };
}

const COMMANDS: CommandDoc[] = [
  {
    id: "ex",
    command: "/ex",
    title: "EX 周回計數器（互動卡片）",
    badge: "雲端雙向同步",
    syncNote: "與網頁版 /tools/ex-counter 即時同步",
    summary:
      "在 Discord 頻道直接叫出指定 EX 關卡的計數卡片，打完一場直接按按鈕 +1，出現 EX 時按「記錄 EX 出現」填寫掉落運氣、至寶與結算加倍。",
    example: "/ex quest: 帕拉諾維亞",
    options: [
      {
        name: "quest",
        required: true,
        description: "輸入關卡名稱或分類（支援即時自動補全，亦支援你在網頁建立的自訂計數器）",
      },
    ],
    tips: [
      "卡片上提供「+ 周回 1 場」、「- 退回 1 場」、「記錄 EX 出現」三顆互動按鈕。",
      "首次在 Discord 使用就會自動建立你的帳號紀錄；登入網頁後可直接看到所有統計、長條圖並匯出 PNG。",
    ],
    preview: {
      embedColor: "#18181b",
      embedTitle: "EX 周回計數器 — 破界星墓 EX",
      embedDescription: "已與 MNST 網頁版雲端即時同步",
      fields: [
        { name: "總周回數", value: "42 場", inline: true },
        { name: "連續未出", value: "7 場", inline: true },
        { name: "EX 出現次數", value: "3 次 (7.1%)", inline: true },
        { name: "累計運氣", value: "18 / 99", inline: true },
        { name: "至寶發動", value: "1 / 3 (33.3%)", inline: true },
        { name: "結算加倍", value: "2 / 3 (66.7%)", inline: true },
      ],
      buttons: [
        { label: "+ 周回 1 場", style: "primary" },
        { label: "- 退回 1 場", style: "secondary" },
        { label: "記錄 EX 出現", style: "success" },
      ],
    },
  },
  {
    id: "monster",
    command: "/monster",
    title: "單一怪物圖鑑快查",
    badge: "免登入即用",
    syncNote: "即時查詢 9,300+ 隻全形態怪物彈珠圖鑑",
    summary:
      "輸入繁中名稱關鍵字或圖鑑編號，立即在 Discord 顯示角色頭像、屬性、擊種、進化型態、對應陷阱、被動技能、Strike Shot 與網頁連結。",
    example: "/monster query: 9592",
    options: [
      {
        name: "query",
        required: true,
        description: "怪物名稱或圖鑑編號（打字時會自動列出最多 25 筆候選角色）",
      },
    ],
    tips: [
      "支援模糊名稱搜尋（如「多佛」、「梅蘭」）或直接輸入編號（如 9592）。",
      "卡片底部附帶「開啟完整圖鑑」連結按鈕，點擊直達網站該角色頁面。",
    ],
    preview: {
      embedColor: "#16a34a",
      embedTitle: "多佛歐茲 (#9592)",
      embedDescription: "木屬性・貫通・獸神化・★6｜入手方式：破界星墓",
      fields: [
        { name: "對應陷阱", value: "反重力護罩、反傳送、反移轉壁" },
        { name: "被動技能", value: "超反重力護罩 / 反傳送 / 聚能：反移轉壁" },
      ],
      buttons: [{ label: "開啟完整圖鑑", style: "link" }],
    },
  },
  {
    id: "search",
    command: "/search",
    title: "多陷阱交集反查（AND）",
    badge: "支援分頁按鈕",
    syncNote: "最多同時組合 3 種陷阱 + 屬性 / 擊種 / 星等",
    summary:
      "攻略高難度關卡需要找適正或替代角時，直接以多條件交集篩選出符合全部陷阱的角色清單，並提供上一頁／下一頁互動翻頁。",
    example: "/search element: 水 ability1: 反重力護罩 ability2: 反移轉壁",
    options: [
      {
        name: "ability1 ~ 3",
        required: false,
        description: "最多選 3 種主要陷阱（採交集 AND 篩選）",
      },
      { name: "element", required: false, description: "屬性篩選（火 / 水 / 木 / 光 / 闇）" },
      { name: "battle_type", required: false, description: "擊種篩選（反射 / 貫通）" },
      { name: "star", required: false, description: "星等篩選（例如 6 星）" },
    ],
    tips: [
      "所有參數皆為選填，可自由組合任意 1～6 個條件。",
      "點「在網頁查看全部」會把相同篩選條件直接帶入網站 /monsters 頁面。",
    ],
    preview: {
      embedColor: "#2563eb",
      embedTitle: "適正角色篩選結果（共 28 隻｜第 1 / 3 頁）",
      embedDescription: "條件：水屬性・反重力護罩・反移轉壁",
      fields: [
        {
          name: "符合角色清單",
          value:
            "• #8317 迦梨時代（貫通 / 獸神化）\n• #7842 範例適正角 A（反射 / 真獸神化）\n• #7410 範例適正角 B（貫通 / 獸神化·改）",
        },
      ],
      buttons: [
        { label: "上一頁", style: "secondary" },
        { label: "下一頁", style: "secondary" },
        { label: "在網頁查看全部", style: "link" },
      ],
    },
  },
  {
    id: "schedule",
    command: "/schedule",
    title: "台服絕級降臨排程",
    badge: "動態倒數時間",
    syncNote: "已對應台灣伺服器時間（UTC+8）",
    summary:
      "查詢目前降臨中（LIVE）、今日或即將開放的超絕、爆絕、轟絕、黎絕降臨時間，透過 Discord 原生時間戳自動顯示相對倒數（如「2 小時後」）。",
    example: "/schedule status: upcoming difficulty: 轟絶",
    options: [
      {
        name: "status",
        required: false,
        description: "篩選時段：進行中 & 即將開放（預設）／現在降臨中／今日排程",
      },
      {
        name: "difficulty",
        required: false,
        description: "篩選難度：黎絶 / 轟絶 / 爆絶 / 超絶",
      },
    ],
    tips: [
      "排程時間已配合台灣伺服器時段自動 +1 小時換算。",
      "底部按鈕「開啟絕級排程」可快速打開網頁版完整降臨行事曆與一鍵加入 Google 行事曆。",
    ],
    preview: {
      embedColor: "#09090b",
      embedTitle: "絕級降臨排程 — 進行中 & 即將開放",
      embedDescription: "顯示已換算之台服降臨時間與即時倒數",
      fields: [
        { name: "LIVE 降臨中", value: "[轟絶] 範例關卡 — 剩餘 1 小時 20 分" },
        { name: "即將開放", value: "[黎絶] 範例關卡 — 今天 19:00 ~ 21:00（3 小時後）" },
      ],
      buttons: [{ label: "開啟絕級排程", style: "link" }],
    },
  },
  {
    id: "progress",
    command: "/progress",
    title: "個人制霸與 Box 進度總覽",
    badge: "雲端雙向同步",
    syncNote: "與網頁版 /checker 即時同步",
    summary:
      "一鍵檢視自己目前的破界星墓 15 關通關進度條、EX 關卡通關與極運統計、個人所持角色 Box 數量以及正在進行中的 EX 計數摘要。",
    example: "/progress",
    options: [],
    tips: [
      "不需輸入任何參數，直接執行即可讀取你與網頁同步的最新進度。",
      "若尚未在網頁勾選進度，卡片會引導你前往 /checker 登入 Discord 開始紀錄。",
    ],
    preview: {
      embedColor: "#18181b",
      embedTitle: "個人攻略進度總覽",
      embedDescription: "資料即時同步自 MNST 雲端檢核表",
      fields: [
        { name: "破界星墓通關", value: "████████░░ 12 / 15 (80%)" },
        { name: "EX 關卡極運", value: "██████░░░░ 6 / 10 (60%)" },
        { name: "所持角色 Box", value: "312 隻", inline: true },
        { name: "EX 計數紀錄", value: "4 個進行中", inline: true },
      ],
      buttons: [{ label: "開啟制霸檢核表", style: "link" }],
    },
  },
];

const TAB_ICONS: Record<string, typeof Sparkles> = {
  ex: Sparkles,
  monster: BookOpen,
  search: Search,
  schedule: CalendarClock,
  progress: CheckSquare,
};

function previewButtonClass(style: "primary" | "secondary" | "success" | "link") {
  switch (style) {
    case "primary":
      return "bg-[#5865F2] text-white";
    case "success":
      return "bg-emerald-600 text-white";
    case "link":
      return "bg-zinc-600 text-zinc-100";
    default:
      return "bg-zinc-700 text-zinc-100";
  }
}

export function BotCommandsShowcase() {
  return (
    <Tabs defaultValue="ex" className="w-full">
      <TabsList className="flex h-auto flex-wrap justify-start gap-1.5 bg-zinc-100/90 p-1.5">
        {COMMANDS.map((cmd) => {
          const Icon = TAB_ICONS[cmd.id] ?? Terminal;
          return (
            <TabsTrigger
              key={cmd.id}
              value={cmd.id}
              className="gap-1.5 rounded-lg px-3 py-2 font-mono text-xs sm:text-sm"
            >
              <Icon className="h-3.5 w-3.5" />
              {cmd.command}
            </TabsTrigger>
          );
        })}
      </TabsList>

      {COMMANDS.map((cmd) => (
        <TabsContent key={cmd.id} value={cmd.id} className="mt-5">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left: Command Documentation */}
            <SpotlightCard className="p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-zinc-950 px-2.5 py-1 font-mono text-sm font-semibold text-white">
                  {cmd.command}
                </span>
                <Badge variant="outline">{cmd.badge}</Badge>
                <span className="text-xs text-zinc-500">{cmd.syncNote}</span>
              </div>

              <h3 className="mt-4 text-lg font-bold text-zinc-950">{cmd.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{cmd.summary}</p>

              {/* Usage Example */}
              <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-zinc-400">使用範例</p>
                <code className="mt-1 block font-mono text-xs text-zinc-900 sm:text-sm">
                  {cmd.example}
                </code>
              </div>

              {/* Options */}
              {cmd.options.length > 0 ? (
                <div className="mt-5">
                  <p className="text-xs font-semibold text-zinc-900">指令參數</p>
                  <div className="mt-2 space-y-2">
                    {cmd.options.map((opt) => (
                      <div
                        key={opt.name}
                        className="flex flex-col gap-1 rounded-xl border border-zinc-100 bg-zinc-50/70 px-3 py-2 sm:flex-row sm:items-baseline sm:gap-2.5"
                      >
                        <div className="flex shrink-0 items-center gap-1.5">
                          <code className="font-mono text-xs font-semibold text-zinc-950">
                            {opt.name}
                          </code>
                          <Badge
                            variant={opt.required ? "default" : "secondary"}
                            className="px-1.5 py-0 text-[10px]"
                          >
                            {opt.required ? "必填" : "選填"}
                          </Badge>
                        </div>
                        <p className="text-xs leading-relaxed text-zinc-600">{opt.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-zinc-500">此指令不需填寫參數，直接送出即可。</p>
              )}

              {/* Tips */}
              <ul className="mt-5 space-y-1.5 border-t border-zinc-100 pt-4 text-xs leading-relaxed text-zinc-600">
                {cmd.tips.map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </SpotlightCard>

            {/* Right: Discord Message Preview Mockup */}
            <div className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-[#313338] p-5 text-zinc-100 shadow-sm lg:col-span-5">
              <div>
                <div className="mb-3 flex items-center justify-between text-[11px] text-zinc-400">
                  <span className="font-medium">Discord 顯示示意</span>
                  <span className="font-mono">{cmd.command}</span>
                </div>

                {/* Bot message header */}
                <div className="flex items-center gap-2.5">
                  <img
                    src="/icon.png"
                    alt="MNST Bot"
                    className="h-8 w-8 rounded-full object-cover ring-1 ring-white/10"
                  />
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-white">MonsterStrike</span>
                    <span className="rounded bg-[#5865F2] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                      APP
                    </span>
                  </div>
                </div>

                {/* Embed body */}
                <div
                  className="mt-3 rounded-lg bg-[#2b2d31] p-3.5"
                  style={{ borderLeft: `4px solid ${cmd.preview.embedColor}` }}
                >
                  <p className="text-sm font-bold text-white">{cmd.preview.embedTitle}</p>
                  <p className="mt-1 text-xs text-zinc-300">{cmd.preview.embedDescription}</p>

                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {cmd.preview.fields.map((field) => (
                      <div key={field.name} className={field.inline ? "col-span-1" : "col-span-2"}>
                        <p className="text-[11px] font-semibold text-zinc-400">{field.name}</p>
                        <p className="mt-0.5 whitespace-pre-line font-mono text-xs text-zinc-100">
                          {field.value}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action buttons */}
                {cmd.preview.buttons && cmd.preview.buttons.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {cmd.preview.buttons.map((btn) => (
                      <span
                        key={btn.label}
                        className={`inline-flex items-center rounded-md px-2.5 py-1.5 text-xs font-medium ${previewButtonClass(btn.style)}`}
                      >
                        {btn.label}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>

              <p className="mt-4 border-t border-white/10 pt-3 text-[11px] text-zinc-400">
                實際顯示將即時讀取 Supabase 最新圖鑑、排程與你的個人同步資料。
              </p>
            </div>
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
