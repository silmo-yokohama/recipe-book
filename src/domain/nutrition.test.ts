// 仕様: docs/specs/screens.md#栄養のグラフ
import { describe, expect, it } from "vitest";
import { BAR_GUIDES, barPercent, nutrientGroups, nutrientVerdict, ratioText } from "./nutrition";
import { NUTRIENTS } from "./nutrition-reference";
import { NUTRIENT_KEYS, type Nutrition } from "./recipe";

/** どの項目もちょうど 1 食の目安の量。overrides で目安の何倍かを変える */
function nutritionAt(
  ratios: Partial<Record<(typeof NUTRIENT_KEYS)[number], number>> = {},
): Nutrition {
  const perServing = Object.fromEntries(
    NUTRIENT_KEYS.map((key) => [key, NUTRIENTS[key].perMeal * (ratios[key] ?? 1)]),
  ) as Nutrition["perServing"];
  return { perServing, summary: null };
}

describe("1 食の目安", () => {
  it("食事摂取基準の男女の平均を 3 で割る", () => {
    expect(NUTRIENTS.energyKcal.perMeal).toBe(800);
    expect(NUTRIENTS.proteinG.perMeal).toBeCloseTo(19.17, 2);
    expect(NUTRIENTS.saltG.perMeal).toBeCloseTo(2.33, 2);
    expect(NUTRIENTS.ironMg.perMeal).toBe(3);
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

describe("barPercent", () => {
  it("目安が真ん中に、2 倍が右の端に来る", () => {
    expect(barPercent(0)).toBe(0);
    expect(barPercent(1)).toBe(50);
    expect(barPercent(2)).toBe(100);
  });

  it("2 倍を超えても端で止める", () => {
    expect(barPercent(3.5)).toBe(100);
  });
});

describe("BAR_GUIDES", () => {
  it("目安の線は真ん中、目安のあたりの帯は 0.8〜1.2 倍の位置に置く", () => {
    expect(BAR_GUIDES.reference).toBe(50);
    expect(BAR_GUIDES.near.left).toBeCloseTo(40, 10);
    expect(BAR_GUIDES.near.width).toBeCloseTo(20, 10);
  });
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

describe("nutrientGroups", () => {
  it("4 つのまとまりを、決まった項目と順で返す", () => {
    const groups = nutrientGroups(nutritionAt());
    expect(groups.map((group) => [group.title, group.rows.map((row) => row.label)])).toEqual([
      ["しっかり摂りたい", ["たんぱく質", "食物繊維"]],
      ["ちょうどよく", ["エネルギー", "脂質", "炭水化物"]],
      ["控えめにしたい", ["食塩"]],
      ["ビタミン・ミネラル", ["ビタミンC", "カルシウム", "鉄", "ビタミンA"]],
    ]);
  });

  it("ビタミンとミネラルは、目安に届かなくても出し、多いほどよい読み方で判定する", () => {
    const vitamins = nutrientGroups(
      nutritionAt({ vitaminCMg: 1.8, calciumMg: 0.5, ironMg: 1, vitaminAUg: 0.1 }),
    )[3];
    expect(vitamins.kind).toBe("more");
    expect(vitamins.rows.map((row) => row.verdict.label)).toEqual([
      "たっぷり",
      "少なめ",
      "目安どおり",
      "少なめ",
    ]);
  });

  it("はたらきは、ビタミンとミネラルにだけ付ける", () => {
    const rows = nutrientGroups(nutritionAt()).flatMap((group) => group.rows);
    const withEffect = rows.filter((row) => row.effect !== null).map((row) => row.key);
    expect(withEffect).toEqual(["vitaminCMg", "calciumMg", "ironMg", "vitaminAUg"]);
    expect(rows.find((row) => row.key === "ironMg")?.effect).toContain("酸素");
  });

  it("量と判定と棒の位置を出す", () => {
    const nutrition: Nutrition = {
      perServing: { ...nutritionAt().perServing, saltG: 3.2, energyKcal: 397 },
      summary: null,
    };
    const [, range, less] = nutrientGroups(nutrition);
    expect(less.rows[0]).toMatchObject({
      key: "saltG",
      label: "食塩",
      verdict: { label: "多め", tone: "warn" },
      detail: "3.2g（目安の約1.4倍）",
    });
    expect(less.rows[0].percent).toBeCloseTo(68.57, 2);
    expect(range.rows[0]).toMatchObject({
      verdict: { label: "少なめ", tone: "neutral" },
      detail: "397kcal（目安の約5割）",
    });
    expect(range.rows[0].percent).toBeCloseTo(24.81, 2);
  });
});
