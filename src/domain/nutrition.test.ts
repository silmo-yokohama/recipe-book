// 仕様: docs/specs/screens.md#栄養のグラフ
import { describe, expect, it } from "vitest";
import {
  GAUGE_ZONES,
  gaugePosition,
  nutrientGroups,
  nutrientVerdict,
  ratioText,
  ringAmountText,
  ringView,
} from "./nutrition";
import { NUTRIENTS } from "./nutrition-reference";
import { NUTRIENT_KEYS, type Nutrition } from "./recipe";

/** どの項目もちょうど 1 食の目安の量。overrides で目安の何倍かを変える */
function nutritionAt(
  ratios: Partial<Record<(typeof NUTRIENT_KEYS)[number], number>> = {},
): Nutrition {
  const perServing = Object.fromEntries(
    NUTRIENT_KEYS.map((key) => [key, NUTRIENTS[key].perMeal * (ratios[key] ?? 1)]),
  ) as Nutrition["perServing"];
  return { perServing, summary: null, advice: null };
}

describe("1 食の目安", () => {
  it("食事摂取基準の男女の平均を 3 で割る", () => {
    expect(NUTRIENTS.energyKcal.perMeal).toBe(800);
    expect(NUTRIENTS.proteinG.perMeal).toBeCloseTo(19.17, 2);
    expect(NUTRIENTS.saltG.perMeal).toBeCloseTo(2.33, 2);
    expect(NUTRIENTS.ironMg.perMeal).toBe(3);
    expect(NUTRIENTS.vitaminDUg.perMeal).toBe(3);
    expect(NUTRIENTS.potassiumMg.perMeal).toBe(750);
    expect(NUTRIENTS.niacinMg.perMeal).toBeCloseTo(4.67, 2);
  });

  it("脂質と炭水化物は、1 日のエネルギーに占める割合の真ん中から出す", () => {
    expect(NUTRIENTS.fatG.perMeal).toBeCloseTo(22.2, 1);
    expect(NUTRIENTS.carbohydrateG.perMeal).toBeCloseTo(115, 5);
  });
});

describe("nutrientVerdict", () => {
  it.each([
    ["more", 1.2, "たっぷり", "good"],
    ["more", 1.19, "目安どおり", "good"],
    ["more", 0.8, "目安どおり", "good"],
    ["more", 0.79, "少なめ", "neutral"],
    ["range", 1.21, "多め", "warn"],
    ["range", 1.2, "ちょうどいい", "good"],
    ["range", 0.8, "ちょうどいい", "good"],
    ["range", 0.79, "少なめ", "neutral"],
    ["less", 1.21, "多め", "warn"],
    ["less", 1.2, "目安くらい", "neutral"],
    ["less", 0.8, "目安くらい", "neutral"],
    ["less", 0.79, "控えめ", "good"],
  ] as const)("%s で目安の %s 倍なら「%s」", (kind, ratio, label, tone) => {
    expect(nutrientVerdict(kind, ratio)).toEqual({ label, tone });
  });
});

describe("gaugePosition", () => {
  it("目安が真ん中に、2 倍が右の端に来る", () => {
    expect(gaugePosition(0)).toBe(0);
    expect(gaugePosition(1)).toBe(0.5);
    expect(gaugePosition(2)).toBe(1);
  });

  it("2 倍を超えても端で止める", () => {
    expect(gaugePosition(3.5)).toBe(1);
  });
});

describe("GAUGE_ZONES", () => {
  it("目安のあたりは 0.8〜1.2 倍の位置に塗る", () => {
    const [near] = GAUGE_ZONES.range;
    expect(near.from).toBeCloseTo(0.4, 10);
    expect(near.to).toBeCloseTo(0.6, 10);
  });

  it.each([0, 0.5, 0.79, 0.8, 1, 1.2, 1.21, 1.8, 2] as const)(
    "目安の %s 倍の位置の塗りは、判定と食い違わない",
    (ratio) => {
      for (const kind of ["more", "range", "less"] as const) {
        const position = gaugePosition(ratio);
        const zones = GAUGE_ZONES[kind];
        const tone = nutrientVerdict(kind, ratio).tone;
        // よい判定はかならず緑の所（境目を含む）に入る
        const touching = zones.find((z) => position >= z.from - 1e-9 && position <= z.to + 1e-9);
        if (tone === "good") expect(touching?.tone).toBe("good");
        // 塗った所の内側では、色が判定と食い違わない
        const inside = zones.find((z) => position > z.from + 1e-9 && position < z.to - 1e-9);
        if (inside) expect(inside.tone).toBe(tone);
      }
    },
  );
});

describe("ratioText", () => {
  it.each([
    [1.37, "目安の約1.4倍"],
    [2, "目安の約2倍"],
    [1.15, "目安の約1.2倍"],
    [1.14, "ほぼ目安どおり"],
    [0.86, "ほぼ目安どおり"],
    [0.85, "目安の約9割"],
    [0.43, "目安の約4割"],
    [0.04, "目安の1割未満"],
  ])("目安の %s 倍は「%s」", (ratio, text) => {
    expect(ratioText(ratio)).toBe(text);
  });
});

describe("ringAmountText", () => {
  it.each([
    [1.37, "1.4倍"],
    [1.15, "1.2倍"],
    [1.14, "目安"],
    [0.86, "目安"],
    [0.85, "9割"],
    [0.43, "4割"],
    [0.1, "1割"],
    [0.09, "わずか"],
    [0.05, "わずか"],
    [0.04, "わずか"],
    [0, "わずか"],
  ])("目安の %s 倍は「%s」", (ratio, text) => {
    expect(ringAmountText(ratio)).toBe(text);
  });
});

describe("ringView", () => {
  it("輪はひと回りで止め、目安の 0.8 倍で色を変え、1.2 倍から中に色を付ける", () => {
    expect(ringView(0.5)).toEqual({ fraction: 0.5, enough: false, over: false, amount: "5割" });
    expect(ringView(0.8)).toMatchObject({ fraction: 0.8, enough: true, over: false });
    expect(ringView(1.2)).toMatchObject({ fraction: 1, enough: true, over: true });
    expect(ringView(3)).toMatchObject({ fraction: 1, amount: "3倍" });
  });

  it.each([0, 0.5, 0.79, 0.8, 1, 1.19, 1.2, 3])(
    "目安の %s 倍の輪の色は、多いほどよい栄養の判定と合う",
    (ratio) => {
      const { enough, over } = ringView(ratio);
      const verdict = nutrientVerdict("more", ratio).label;
      expect([enough, over]).toEqual(
        verdict === "たっぷり"
          ? [true, true]
          : verdict === "目安どおり"
            ? [true, false]
            : [false, false],
      );
    },
  );
});

describe("nutrientGroups", () => {
  it("3 つのまとまりを、決まった出し方と項目と順で返す", () => {
    const groups = nutrientGroups(nutritionAt());
    expect(
      groups.map((group) => [
        group.chart === "ring" ? group.title : null,
        group.chart,
        group.rows.map((row) => row.short),
      ]),
    ).toEqual([
      [null, "gauge", ["エネルギー", "たんぱく質", "脂質", "炭水化物", "食物繊維", "食塩"]],
      [
        "ビタミン",
        "ring",
        ["A", "D", "E", "K", "B1", "B2", "ナイアシン", "B6", "B12", "葉酸", "C"],
      ],
      ["ミネラル", "ring", ["カリウム", "カルシウム", "マグネシウム", "鉄", "亜鉛"]],
    ]);
  });

  it("どの項目も、ちょうど 1 つのまとまりに入る", () => {
    const keys = nutrientGroups(nutritionAt()).flatMap((group) => group.rows.map((row) => row.key));
    expect([...keys].sort()).toEqual([...NUTRIENT_KEYS].sort());
  });

  it("メーターの項目は、項目ごとの読み方で判定する", () => {
    const [main] = nutrientGroups(nutritionAt());
    expect(main.rows.map((row) => [row.key, row.kind])).toEqual([
      ["energyKcal", "range"],
      ["proteinG", "more"],
      ["fatG", "range"],
      ["carbohydrateG", "range"],
      ["fiberG", "more"],
      ["saltG", "less"],
    ]);
  });

  it("丸いメーターの項目は、どれも多いほどよい読み方にする", () => {
    const rows = nutrientGroups(nutritionAt())
      .filter((group) => group.chart === "ring")
      .flatMap((group) => group.rows);
    expect(rows).toHaveLength(16);
    expect(rows.every((row) => row.kind === "more")).toBe(true);
  });

  it("ビタミンとミネラルは、目安に届かなくても出し、多いほどよい読み方で判定する", () => {
    const [, vitamins, minerals] = nutrientGroups(
      nutritionAt({ vitaminCMg: 1.8, vitaminAUg: 0.1, calciumMg: 0.5, ironMg: 1 }),
    );
    const verdictOf = (key: string) =>
      [...vitamins.rows, ...minerals.rows].find((row) => row.key === key)?.verdict.label;
    expect(["vitaminCMg", "vitaminAUg", "calciumMg", "ironMg"].map(verdictOf)).toEqual([
      "たっぷり",
      "少なめ",
      "少なめ",
      "目安どおり",
    ]);
  });

  it("はたらきは、ビタミンとミネラルの 16 個すべてに付け、ほかには付けない", () => {
    const groups = nutrientGroups(nutritionAt());
    for (const group of groups) {
      const ring = group.chart === "ring";
      expect(group.rows.every((row) => (row.effect !== null) === ring)).toBe(true);
    }
    const rows = groups.flatMap((group) => group.rows);
    expect(rows.filter((row) => row.effect !== null)).toHaveLength(16);
    expect(rows.find((row) => row.key === "ironMg")?.effect).toContain("酸素");
  });

  it("量と判定とメーターの位置を出す", () => {
    const nutrition: Nutrition = {
      perServing: { ...nutritionAt().perServing, saltG: 3.2, energyKcal: 397 },
      summary: null,
      advice: null,
    };
    const [main] = nutrientGroups(nutrition);
    const salt = main.rows.find((row) => row.key === "saltG");
    const energy = main.rows.find((row) => row.key === "energyKcal");
    expect(salt).toMatchObject({
      label: "食塩",
      verdict: { label: "多め", tone: "warn" },
      amount: "3.2g",
      ratio: "目安の約1.4倍",
      detail: "3.2g（目安の約1.4倍）",
    });
    expect(salt?.position).toBeCloseTo(0.6857, 4);
    expect(energy?.verdict).toEqual({ label: "少なめ", tone: "neutral" });
    expect(energy?.position).toBeCloseTo(0.2481, 4);
  });
});
