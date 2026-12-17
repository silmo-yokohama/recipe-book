// 仕様: docs/specs/screens.md#栄養のグラフ
// 栄養の 1 食の目安と、画面での分け方、数値の出どころの名前。値の決め方は docs/decisions/spec/0026-nutrition-reference-per-meal.md にある。
import type { NutrientKey } from "./recipe";

/** 栄養の数値のもとにした資料。数値はこの表から scripts/food-table で計算する */
export const FOOD_COMPOSITION_TABLE = "日本食品標準成分表（八訂）増補2023年";

/** 1 食の目安のもとにした資料 */
export const INTAKE_STANDARD = "日本人の食事摂取基準（2025年版）";

/**
 * グラフの読み方。
 * more は多いほどよい、range は目安のあたりがよい、less は少ないほどよい
 */
export type NutrientKind = "more" | "range" | "less";

/** 栄養 1 項目の名前、短い名前（丸いメーターの下に出す）、判定の読み方、単位、1 食の目安 */
export type NutrientInfo = {
  label: string;
  short?: string;
  kind: NutrientKind;
  unit: string;
  perMeal: number;
};

/** 1 日の食事の回数。1 日の量をこれで割って 1 食分にする */
const MEALS_PER_DAY = 3;

/** 男女の平均 */
function average(men: number, women: number): number {
  return (men + women) / 2;
}

/** 1 日の量を 1 食分にする。男女の平均を 1 日の食事の回数で割る */
function perMeal(men: number, women: number): number {
  return average(men, women) / MEALS_PER_DAY;
}

/** 1 日のエネルギーの目安（kcal）。エネルギー、脂質、炭水化物の目安をここから出す */
const DAILY_ENERGY_KCAL = average(2750, 2050);

/** エネルギーの割合（%）から、1 食で摂る重さ（g）を出す。1g あたりのエネルギーは脂質 9kcal、炭水化物 4kcal */
function gramsFromEnergyShare(percent: number, kcalPerGram: number): number {
  return (DAILY_ENERGY_KCAL * percent) / 100 / kcalPerGram / MEALS_PER_DAY;
}

/**
 * 項目ごとの名前、読み方、単位、1 食の目安。
 * 1 食の目安のもとにした資料（INTAKE_STANDARD）の 30〜49 歳、身体活動レベル「ふつう」の値から出す
 */
export const NUTRIENTS = {
  energyKcal: {
    label: "エネルギー",
    kind: "range",
    unit: "kcal",
    perMeal: DAILY_ENERGY_KCAL / MEALS_PER_DAY,
  },
  proteinG: { label: "たんぱく質", kind: "more", unit: "g", perMeal: perMeal(65, 50) },
  // 目標量 20〜30% の真ん中
  fatG: { label: "脂質", kind: "range", unit: "g", perMeal: gramsFromEnergyShare(25, 9) },
  // 目標量 50〜65% の真ん中
  carbohydrateG: {
    label: "炭水化物",
    kind: "range",
    unit: "g",
    perMeal: gramsFromEnergyShare(57.5, 4),
  },
  fiberG: { label: "食物繊維", kind: "more", unit: "g", perMeal: perMeal(22, 18) },
  saltG: { label: "食塩", kind: "less", unit: "g", perMeal: perMeal(7.5, 6.5) },
  // ビタミンとミネラルは、推奨量があれば推奨量、なければ目安量から出す。short は丸いメーターの下に出す短い名前
  vitaminAUg: {
    label: "ビタミンA",
    short: "A",
    kind: "more",
    unit: "µg",
    perMeal: perMeal(900, 700),
  },
  vitaminDUg: { label: "ビタミンD", short: "D", kind: "more", unit: "µg", perMeal: perMeal(9, 9) },
  vitaminEMg: {
    label: "ビタミンE",
    short: "E",
    kind: "more",
    unit: "mg",
    perMeal: perMeal(6.5, 6),
  },
  vitaminKUg: {
    label: "ビタミンK",
    short: "K",
    kind: "more",
    unit: "µg",
    perMeal: perMeal(150, 150),
  },
  vitaminB1Mg: {
    label: "ビタミンB1",
    short: "B1",
    kind: "more",
    unit: "mg",
    perMeal: perMeal(1.2, 0.9),
  },
  vitaminB2Mg: {
    label: "ビタミンB2",
    short: "B2",
    kind: "more",
    unit: "mg",
    perMeal: perMeal(1.7, 1.2),
  },
  // ナイアシン当量（mgNE）
  niacinMg: {
    label: "ナイアシン",
    short: "ナイアシン",
    kind: "more",
    unit: "mg",
    perMeal: perMeal(16, 12),
  },
  vitaminB6Mg: {
    label: "ビタミンB6",
    short: "B6",
    kind: "more",
    unit: "mg",
    perMeal: perMeal(1.5, 1.2),
  },
  vitaminB12Ug: {
    label: "ビタミンB12",
    short: "B12",
    kind: "more",
    unit: "µg",
    perMeal: perMeal(4, 4),
  },
  folateUg: { label: "葉酸", short: "葉酸", kind: "more", unit: "µg", perMeal: perMeal(240, 240) },
  vitaminCMg: {
    label: "ビタミンC",
    short: "C",
    kind: "more",
    unit: "mg",
    perMeal: perMeal(100, 100),
  },
  potassiumMg: {
    label: "カリウム",
    short: "カリウム",
    kind: "more",
    unit: "mg",
    perMeal: perMeal(2500, 2000),
  },
  calciumMg: {
    label: "カルシウム",
    short: "カルシウム",
    kind: "more",
    unit: "mg",
    perMeal: perMeal(750, 650),
  },
  magnesiumMg: {
    label: "マグネシウム",
    short: "マグネシウム",
    kind: "more",
    unit: "mg",
    perMeal: perMeal(380, 290),
  },
  // 女性は月経ありの値
  ironMg: { label: "鉄", short: "鉄", kind: "more", unit: "mg", perMeal: perMeal(7.5, 10.5) },
  zincMg: { label: "亜鉛", short: "亜鉛", kind: "more", unit: "mg", perMeal: perMeal(9.5, 8) },
} as const satisfies Record<NutrientKey, NutrientInfo>;

/**
 * グラフに出す 3 つのまとまり。並びは画面の順。
 * chart の gauge は半円のメーターとレーダーをタブで切り替える見せ方で、見出しを付けない。
 * ring は目安でひと回りする丸いメーター
 */
export const NUTRIENT_GROUPS = [
  {
    chart: "gauge",
    keys: ["energyKcal", "proteinG", "fatG", "carbohydrateG", "fiberG", "saltG"],
  },
  {
    chart: "ring",
    title: "ビタミン",
    note: "体の調子を整える。丸を押すと、はたらきが出る",
    keys: [
      "vitaminAUg",
      "vitaminDUg",
      "vitaminEMg",
      "vitaminKUg",
      "vitaminB1Mg",
      "vitaminB2Mg",
      "niacinMg",
      "vitaminB6Mg",
      "vitaminB12Ug",
      "folateUg",
      "vitaminCMg",
    ],
  },
  {
    chart: "ring",
    title: "ミネラル",
    note: "骨や血のもとになる。丸を押すと、はたらきが出る",
    keys: ["potassiumMg", "calciumMg", "magnesiumMg", "ironMg", "zincMg"],
  },
] as const satisfies readonly (
  | { chart: "gauge"; keys: readonly NutrientKey[] }
  // 丸いメーターは輪が埋まるほどよい見せ方なので、多いほどよい（kind が more の）項目にだけ使う
  | { chart: "ring"; title: string; note: string; keys: readonly NutrientKey[] }
)[];

/** 丸いメーターを押すと出す、体の中でのはたらき。ビタミンとミネラルにだけ付ける */
export const NUTRIENT_EFFECTS: Partial<Record<NutrientKey, string>> = {
  vitaminAUg: "暗いところでものを見る働きを助け、肌やのどの粘膜を健やかに保ちます。",
  vitaminDUg: "カルシウムの吸収を助けて、骨や歯を丈夫にします。",
  vitaminEMg: "体の中の脂が傷むのを防ぎ、細胞を守ります。",
  vitaminKUg: "けがをしたときに血を固めて止めます。骨づくりも助けます。",
  vitaminB1Mg: "ごはんなどの糖質をエネルギーに変えます。足りないと疲れやすくなります。",
  vitaminB2Mg: "脂質をエネルギーに変え、肌や髪を健やかに保ちます。",
  niacinMg: "糖質や脂質からエネルギーをつくるのを助けます。",
  vitaminB6Mg: "たんぱく質を分けたり組み立てたりして、体づくりに使えるようにします。",
  vitaminB12Ug: "葉酸といっしょに赤血球をつくり、神経の働きを保ちます。",
  folateUg: "赤血球や、新しい細胞をつくるのを助けます。",
  vitaminCMg: "肌や血管を丈夫にするコラーゲンづくりを助けます。鉄の吸収も助けます。",
  potassiumMg: "余分な塩分を、体の外へ出すのを助けます。",
  calciumMg: "骨や歯をつくります。筋肉を動かしたり、神経が働いたりするのにも使われます。",
  magnesiumMg: "骨をつくり、筋肉や神経の働きを整えます。",
  ironMg: "血液の中で、酸素を体じゅうに運びます。足りないと疲れやすくなります。",
  zincMg: "新しい細胞をつくり、味を感じる働きを保ちます。",
};
