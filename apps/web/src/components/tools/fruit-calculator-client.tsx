"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

type FruitScope = "race" | "battleType" | "warType";
type FruitGrade = "L" | "M" | "N";

interface FruitDef {
  id: string;
  label: string;
  scope: FruitScope;
  values: Record<FruitGrade, number>;
}

const FRUITS: FruitDef[] = [
  { id: "race-atk", label: "同族加擊", scope: "race", values: { L: 3000, M: 2500, N: 2000 } },
  { id: "race-atk-spd", label: "同族加擊速", scope: "race", values: { L: 2000, M: 1750, N: 1500 } },
  { id: "race-atk-hp", label: "同族加命擊", scope: "race", values: { L: 2000, M: 1750, N: 1500 } },
  {
    id: "battle-atk",
    label: "擊種加擊",
    scope: "battleType",
    values: { L: 1500, M: 1250, N: 1000 },
  },
  {
    id: "battle-atk-spd",
    label: "擊種加擊速",
    scope: "battleType",
    values: { L: 1000, M: 850, N: 750 },
  },
  {
    id: "battle-atk-hp",
    label: "擊種加命擊",
    scope: "battleType",
    values: { L: 1000, M: 850, N: 750 },
  },
  { id: "war-atk", label: "戰型加擊", scope: "warType", values: { L: 1500, M: 1250, N: 1000 } },
  {
    id: "war-atk-spd",
    label: "戰型加擊速",
    scope: "warType",
    values: { L: 1000, M: 850, N: 750 },
  },
  {
    id: "war-atk-hp",
    label: "戰型加命擊",
    scope: "warType",
    values: { L: 1000, M: 850, N: 750 },
  },
];

const FRUIT_MAP = new Map(FRUITS.map((f) => [f.id, f]));

const RACES = ["種族 A", "種族 B", "種族 C", "種族 D"] as const;
const BATTLE_TYPES = ["反射", "貫通"] as const;
const WAR_TYPES = ["平衡型", "力量型", "速度型", "砲擊型"] as const;
const GRADES: Array<{ value: FruitGrade; label: string }> = [
  { value: "L", label: "特L" },
  { value: "M", label: "特M" },
  { value: "N", label: "特級" },
];

interface EquippedFruit {
  fruitId: string;
  grade: FruitGrade;
}

interface MemberConfig {
  label: string;
  race: string;
  battleType: string;
  warType: string;
  fruits: [EquippedFruit, EquippedFruit, EquippedFruit];
}

function createInitialMembers(): MemberConfig[] {
  return [
    {
      label: "1P",
      race: "種族 A",
      battleType: "貫通",
      warType: "平衡型",
      fruits: [
        { fruitId: "race-atk", grade: "L" },
        { fruitId: "race-atk-spd", grade: "L" },
        { fruitId: "race-atk-hp", grade: "L" },
      ],
    },
    {
      label: "2P",
      race: "種族 A",
      battleType: "貫通",
      warType: "平衡型",
      fruits: [
        { fruitId: "battle-atk", grade: "L" },
        { fruitId: "battle-atk-spd", grade: "L" },
        { fruitId: "battle-atk-hp", grade: "L" },
      ],
    },
    {
      label: "3P",
      race: "種族 A",
      battleType: "貫通",
      warType: "平衡型",
      fruits: [
        { fruitId: "war-atk", grade: "L" },
        { fruitId: "war-atk-spd", grade: "L" },
        { fruitId: "war-atk-hp", grade: "L" },
      ],
    },
    {
      label: "4P",
      race: "種族 B",
      battleType: "貫通",
      warType: "速度型",
      fruits: [
        { fruitId: "race-atk", grade: "L" },
        { fruitId: "", grade: "L" },
        { fruitId: "", grade: "L" },
      ],
    },
  ];
}

export function FruitCalculatorClient() {
  const [members, setMembers] = useState<MemberConfig[]>(createInitialMembers);

  const calculation = useMemo(() => {
    const warnings: string[] = [];
    // Track duplicate fruits within the same group (scope + groupValue + fruitId)
    const groupOccurrences = new Map<string, string[]>();

    for (const member of members) {
      for (const equipped of member.fruits) {
        if (!equipped.fruitId) continue;
        const def = FRUIT_MAP.get(equipped.fruitId);
        if (!def) continue;
        const groupVal =
          def.scope === "race"
            ? member.race
            : def.scope === "battleType"
              ? member.battleType
              : member.warType;
        const key = `${def.scope}:${groupVal}:${def.id}`;
        const list = groupOccurrences.get(key) ?? [];
        list.push(
          `${member.label}(${def.label} 特${equipped.grade === "N" ? "級" : equipped.grade})`,
        );
        groupOccurrences.set(key, list);
      }
    }

    for (const [key, holders] of groupOccurrences.entries()) {
      if (holders.length > 1) {
        const parts = key.split(":");
        const groupVal = parts[1] ?? "";
        const def = FRUIT_MAP.get(parts[2] ?? "");
        warnings.push(
          `「${groupVal}」重複裝備了 ${def?.label ?? ""}（${holders.join("、")}），同效果僅會取最高等級計算。`,
        );
      }
    }

    // Compute per-member attack bonus
    const memberResults = members.map((target) => {
      const bestByFruit = new Map<string, { label: string; value: number }>();

      for (const source of members) {
        for (const equipped of source.fruits) {
          if (!equipped.fruitId) continue;
          const def = FRUIT_MAP.get(equipped.fruitId);
          if (!def) continue;

          const applies =
            (def.scope === "race" && source.race === target.race) ||
            (def.scope === "battleType" && source.battleType === target.battleType) ||
            (def.scope === "warType" && source.warType === target.warType);

          if (!applies) continue;
          const val = def.values[equipped.grade];
          const existing = bestByFruit.get(def.id);
          if (!existing || val > existing.value) {
            bestByFruit.set(def.id, { label: def.label, value: val });
          }
        }
      }

      const breakdown = [...bestByFruit.values()];
      const totalAtk = breakdown.reduce((sum, item) => sum + item.value, 0);
      return { totalAtk, breakdown };
    });

    return { memberResults, warnings };
  }, [members]);

  const updateMemberField = (
    idx: number,
    field: "race" | "battleType" | "warType",
    value: string,
  ) => {
    setMembers((prev) => prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m)));
  };

  const updateFruit = (memberIdx: number, fruitIdx: 0 | 1 | 2, patch: Partial<EquippedFruit>) => {
    setMembers((prev) =>
      prev.map((m, i) => {
        if (i !== memberIdx) return m;
        const nextFruits = [...m.fruits] as [EquippedFruit, EquippedFruit, EquippedFruit];
        nextFruits[fruitIdx] = { ...nextFruits[fruitIdx]!, ...patch };
        return { ...m, fruits: nextFruits };
      }),
    );
  };

  const handleResetEmpty = () => {
    setMembers((prev) =>
      prev.map((m) => ({
        ...m,
        fruits: [
          { fruitId: "", grade: "L" },
          { fruitId: "", grade: "L" },
          { fruitId: "", grade: "L" },
        ],
      })),
    );
  };

  return (
    <div className="space-y-6">
      {/* Summary & Warnings */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-500">
          同族三果 + 擊種三果 + 戰型三果全特L 最高可疊加{" "}
          <span className="font-mono font-semibold text-zinc-950">+14,000</span> 攻擊力。
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setMembers(createInitialMembers())}>
            載入範例配置
          </Button>
          <Button variant="outline" size="sm" onClick={handleResetEmpty}>
            <RotateCcw className="h-3.5 w-3.5" />
            清空所有果實
          </Button>
        </div>
      </div>

      {calculation.warnings.length > 0 ? (
        <div className="rounded-xl border border-zinc-900 bg-zinc-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-950">
            <AlertTriangle className="h-4 w-4" />
            偵測到重複果實配置（{calculation.warnings.length} 項）
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-zinc-700">
            {calculation.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* 4 Member Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {members.map((member, mIdx) => {
          const result = calculation.memberResults[mIdx]!;
          return (
            <Card key={member.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <div className="flex items-center gap-2">
                  <Badge variant="default">{member.label}</Badge>
                  <CardTitle className="text-base">
                    總加擊{" "}
                    <span className="font-mono text-lg font-bold text-zinc-950">
                      +{result.totalAtk.toLocaleString("zh-TW")}
                    </span>
                  </CardTitle>
                </div>
                <span className="text-xs text-zinc-400">{result.breakdown.length} 種生效</span>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Race / BattleType / WarType */}
                <div className="grid grid-cols-3 gap-2">
                  <select
                    aria-label={`${member.label} 種族`}
                    value={member.race}
                    onChange={(e) => updateMemberField(mIdx, "race", e.target.value)}
                    className="h-9 rounded-lg border border-zinc-200 bg-white px-2 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-950"
                  >
                    {RACES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={`${member.label} 擊種`}
                    value={member.battleType}
                    onChange={(e) => updateMemberField(mIdx, "battleType", e.target.value)}
                    className="h-9 rounded-lg border border-zinc-200 bg-white px-2 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-950"
                  >
                    {BATTLE_TYPES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={`${member.label} 戰型`}
                    value={member.warType}
                    onChange={(e) => updateMemberField(mIdx, "warType", e.target.value)}
                    className="h-9 rounded-lg border border-zinc-200 bg-white px-2 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-950"
                  >
                    {WAR_TYPES.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3 Fruit Slots */}
                <div className="space-y-2">
                  {([0, 1, 2] as const).map((fIdx) => {
                    const equipped = member.fruits[fIdx];
                    return (
                      <div key={fIdx} className="flex items-center gap-2">
                        <span className="w-11 shrink-0 font-mono text-xs text-zinc-400">
                          果實 {fIdx + 1}
                        </span>
                        <select
                          aria-label={`${member.label} 果實 ${fIdx + 1}`}
                          value={equipped.fruitId}
                          onChange={(e) => updateFruit(mIdx, fIdx, { fruitId: e.target.value })}
                          className="h-9 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-950"
                        >
                          <option value="">（無裝備）</option>
                          {FRUITS.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label={`${member.label} 果實 ${fIdx + 1} 等級`}
                          value={equipped.grade}
                          disabled={!equipped.fruitId}
                          onChange={(e) =>
                            updateFruit(mIdx, fIdx, { grade: e.target.value as FruitGrade })
                          }
                          className="h-9 w-20 rounded-lg border border-zinc-200 bg-white px-2 text-xs text-zinc-900 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-zinc-950"
                        >
                          {GRADES.map((g) => (
                            <option key={g.value} value={g.value}>
                              {g.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>

                {/* Breakdown Badges */}
                {result.breakdown.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 border-t border-zinc-100 pt-3">
                    {result.breakdown.map((b) => (
                      <span
                        key={b.label}
                        className="rounded border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[11px] text-zinc-700"
                      >
                        {b.label} +{b.value}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="border-t border-zinc-100 pt-3 text-xs text-zinc-400">
                    尚未吃到任何加擊果實加成
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
