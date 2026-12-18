import { describe, expect, it } from "vitest";
import { toTraditional } from "../core/converter.js";
import { parseBiliMonsterDetailWikitext } from "../sources/biligame/monster-detail.parser.js";
import { parseMonsters } from "../sources/biligame/monster.parser.js";
import { parseExQuests } from "../sources/gamewith/ex-quest.parser.js";
import { parseQuestTierItems } from "../sources/gamewith/quest-tier.parser.js";
import { parseGameWithSchedule, parseSchedulePeriod } from "../sources/gamewith/schedule.parser.js";
import { parseZekkyuQuests } from "../sources/gamewith/zekkyu-quest.parser.js";

describe("converter", () => {
  it("converts simplified Chinese and applies Monster Strike terminology", () => {
    expect(toTraditional("反重力护罩 / 反转移壁")).toBe("反重力護罩 / 反移轉壁");
  });
});

describe("parseMonsters", () => {
  it("parses tr rows with data-param attributes, full image url, and abilities", () => {
    const html = `
      <table>
        <tr data-param1="火" data-param2="兽神化" data-param3="扭蛋" data-param4="6" data-param5="神">
          <td>
            <img src="https://patchwiki.biligame.com/images/gwdz/thumb/a/ab/1234.jpg/70px-1234.jpg" />
            <a href="/gwdz/NO.1234">炎之勇者</a>
          </td>
        </tr>
        <tr>
          <th class="juse-xx">反射/平衡型</th>
          <th class="juse-bd">反重力护罩+反转移壁/扫雷者M</th>
          <th class="juse-ss">自身的力量与速度提升</th>
        </tr>
      </table>
    `;

    const result = parseMonsters(html);
    expect(result).toHaveLength(1);
    const monster = result[0]!;
    expect(monster.number).toBe(1234);
    expect(monster.name).toBe("炎之勇者");
    expect(monster.element).toBe("火");
    expect(monster.star).toBe(6);
    expect(monster.battleType).toBe("反射");
    expect(monster.sourceImageUrl).toBe("https://patchwiki.biligame.com/images/gwdz/a/ab/1234.jpg");
    expect(monster.abilities).toEqual(["反重力護罩", "反移轉壁", "掃雷者"]);
  });
});

describe("parseSchedulePeriod & parseGameWithSchedule", () => {
  it("handles year rollover from December to January in Taiwan time (+08:00)", () => {
    const ref = new Date("2026-12-30T10:00:00Z");
    const period = parseSchedulePeriod("1/2(土)19:00〜1/2(土)21:00", ref);
    expect(period.startAt).toBe("2027-01-02T19:00:00+08:00");
    expect(period.endAt).toBe("2027-01-02T21:00:00+08:00");
  });

  it("extracts schedule entries with questName, questUrl, and difficulty", () => {
    const html = `
      <h3>絶級クエストの降臨スケジュール</h3>
      <div class="monst-tekisei-table">
        <table>
          <tr><th>5/10(日)19:00〜5/10(日)21:00</th></tr>
          <tr>
            <td>
              <img data-original="https://img.gamewith.jp/article_tools/monst/gacha/7777.jpg" />
              <a href="/article/show/111">黎絶クエスト</a>
              <a href="/article/show/111">黎絶攻略</a>
            </td>
          </tr>
        </table>
      </div>
    `;

    const entries = parseGameWithSchedule(
      html,
      "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/",
      new Date("2026-05-09T00:00:00Z"),
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      monsterNumber: 7777,
      difficulty: "黎絶",
      questName: "黎絶クエスト",
      startAt: "2026-05-10T19:00:00+08:00",
      endAt: "2026-05-10T21:00:00+08:00",
    });
  });
});

describe("parseExQuests", () => {
  it("extracts EX quests with sortOrder", () => {
    const html = `
      <h3>天魔の孤城のEXクエスト</h3>
      <table>
        <tr><td><img data-original="https://img.gamewith.jp/5001.jpg" /></td></tr>
        <tr><td><img data-original="https://img.gamewith.jp/5002.jpg" /></td></tr>
      </table>
    `;
    const entries = parseExQuests(html, "https://gamewith.jp/");
    expect(entries).toEqual([
      { monsterNumber: 5001, category: "天魔的孤城", sortOrder: 0 },
      { monsterNumber: 5002, category: "天魔的孤城", sortOrder: 1 },
    ]);
  });
});

describe("parseQuestTierItems", () => {
  it("extracts group-based tier items (グループA / グループB / 新階層)", () => {
    const html = `
      <h3>各クエストの攻略一覧</h3>
      <div class="monst-tekisei-table2">
        <table>
          <tr><th>グループA</th></tr>
          <tr>
            <td>
              <img src="https://img.gamewith.jp/3382.jpg" />
              <img src="https://img.gamewith.jp/7475.jpg" />
            </td>
          </tr>
          <tr><th>新階層</th></tr>
          <tr>
            <td>
              <img src="https://img.gamewith.jp/4617.jpg" />
              <img src="https://img.gamewith.jp/article_tools/monst/gacha/merankorin_j.jpg" />
              <img src="https://img.gamewith.jp/article_tools/monst/gacha/dovaooz_j.jpg" />
            </td>
          </tr>
        </table>
      </div>
    `;

    const items = parseQuestTierItems(html, "https://gamewith.jp/");
    expect(items).toEqual([
      { monsterNumber: 3382, tier: "組別A", slotOrder: 1 },
      { monsterNumber: 7475, tier: "組別A", slotOrder: 2 },
      { monsterNumber: 4617, tier: "新階層", slotOrder: 1 },
      { monsterNumber: 9101, tier: "新階層", slotOrder: 2 },
      { monsterNumber: 9592, tier: "新階層", slotOrder: 3 },
    ]);
  });

  it("also supports legacy 1-5 and 6-10 tier headers without fake padding", () => {
    const html = `
      <h3>各クエストの攻略一覧</h3>
      <div class="monst-tekisei-table2">
        <table>
          <tr><th>1〜5階層</th></tr>
          <tr>
            <td>
              <img src="https://img.gamewith.jp/1001.jpg" />
              <img src="https://img.gamewith.jp/1002.jpg" />
            </td>
          </tr>
          <tr><th>6〜10階層</th></tr>
          <tr>
            <td>
              <img src="https://img.gamewith.jp/2001.jpg" />
            </td>
          </tr>
        </table>
      </div>
    `;

    const items = parseQuestTierItems(html, "https://gamewith.jp/");
    expect(items).toEqual([
      { monsterNumber: 1001, tier: "1-5", slotOrder: 1 },
      { monsterNumber: 1002, tier: "1-5", slotOrder: 2 },
      { monsterNumber: 2001, tier: "6-10", slotOrder: 1 },
    ]);
  });
});

describe("parseZekkyuQuests", () => {
  it("extracts Zekkyu quests across sections with guideUrl, subLabel, and numeric or nullable monsterNumber", () => {
    const html = `
      <h2>黎絶クエスト一覧83</h2>
      <div class="monst-tekisei-table">
        <table>
          <tr>
            <td>
              <a href="https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/577516">
                <img src="https://img.gamewith.jp/assets/images/common/transparent1px.png" data-original="https://img.gamewith.jp/article_tools/monst/gacha/9438.jpg" alt="セレボラ" />
                <noscript><img src="https://img.gamewith.jp/article_tools/monst/gacha/9438.jpg" alt="セレボラ" /></noscript>
                セレボラ<br>【黎絶】
              </a>
            </td>
          </tr>
        </table>
      </div>
      <h2>超絶クエスト一覧12</h2>
      <div class="monst-tekisei-table">
        <table>
          <tr>
            <td>
              <a href="https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/580698">
                <img src="https://img.gamewith.jp/assets/images/common/transparent1px.png" data-original="https://img.gamewith.jp/article_tools/monst/gacha/shugo_54.jpg" alt="叫喚" />
                叫喚<br>【超絶】
              </a>
            </td>
          </tr>
        </table>
      </div>
    `;

    const items = parseZekkyuQuests(
      html,
      "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/21559",
    );
    expect(items).toEqual([
      {
        difficulty: "黎絕",
        questName: "セレボラ",
        subLabel: "黎絕",
        guideUrl: "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/577516",
        monsterNumber: 9438,
        sourceImageUrl: "https://img.gamewith.jp/article_tools/monst/gacha/9438.jpg",
        sortOrder: 1,
      },
      {
        difficulty: "超絕",
        questName: "叫喚",
        subLabel: "超絕",
        guideUrl: "https://xn--eckwa2aa3a9c8j8bve9d.gamewith.jp/article/show/580698",
        monsterNumber: null,
        sourceImageUrl: "https://img.gamewith.jp/article_tools/monst/gacha/shugo_54.jpg",
        sortOrder: 1,
      },
    ]);
  });
});

describe("parseBiliMonsterDetailWikitext", () => {
  it("parses stats, bumps, connect/shot/assist skills, SS stages, CV, and evolution chain", () => {
    const raw = `
      {{角色形态选卡|编号=6143|形态=兽神化·改}}
      {{角色形态选卡|编号=9621|形态=真兽神化}}
      {{角色图鉴
      |图鉴编号=9621
      |种族=魔王
      |战型=超平衡型
      |运气技能=暴击
      |评分=木村真悠
      |被动技能=超反重力护罩/超反伤害壁
      |聚能被动=反转移壁
      |弹射技能=碰触到的敌人弱点倍率提升15%
      |协助技能=攻击力提升10%
      |主友情=爆绝实心弹
      |主友情属性=光
      |主威力=212625
      |副友情=反射墙壁炸弹
      |副友情属性=无
      |副威力=115875
      |HP=22378
      |攻击力=35787
      |速度=385.40
      |SS=自强化&弱点爆出（12+8）
      |1阶段解说=<b></b>
      *自强化：1.2倍
      |2阶段解说=*自强化：1.5倍
      |角色日文名=ネクロマンス・ジュリエット
      |推荐果实=加击
      |所属系列=恶魔歌剧
      }}
    `;
    const list = parseBiliMonsterDetailWikitext(raw);
    expect(list).toHaveLength(1);
    const d = list[0]!;
    expect(d.number).toBe(9621);
    expect(d.jpName).toBe("ネクロマンス・ジュリエット");
    expect(d.cv).toBe("木村真悠");
    expect(d.warType).toBe("超平衡型");
    expect(d.gaugePassives).toEqual(["反移轉壁"]);
    expect(d.mainBump).toBe("爆絕實心彈");
    expect(d.mainBumpPower).toBe("212625");
    expect(d.shotSkill).toContain("弱點倍率");
    expect(d.ssStage1).toBe("• 自強化：1.2倍");
    expect(d.evolutionChain).toEqual([
      { number: 6143, form: "獸神化·改" },
      { number: 9621, form: "真獸神化" },
    ]);
  });
});
