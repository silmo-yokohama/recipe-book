// 仕様: docs/specs/screens.md#栄養のグラフ
// 栄養の 1 食の目安と、画面での分け方。値の決め方は docs/decisions/spec/0026-nutrition-reference-per-meal.md にある。
import type { NutrientKey } from "./recipe";

/**
 * グラフの読み方。
 * more は多いほどよい、range は目安のあたりがよい、less は少ないほどよい
 */
export type NutrientKind = "more" | "range" | "less";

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
 * 項目ごとの名前、単位、1 食の目安。
 * 日本人の食事摂取基準（2025 年版）の 30〜49 歳、身体活動レベル「ふつう」の値から出す
 */
export const NUTRIENTS = {
  energyKcal: { label: "エネルギー", unit: "kcal", perMeal: DAILY_ENERGY_KCAL / MEALS_PER_DAY },
  proteinG: { label: "たんぱく質", unit: "g", perMeal: perMeal(65, 50) },
  // 目標量 20〜30% の真ん中
  fatG: { label: "脂質", unit: "g", perMeal: gramsFromEnergyShare(25, 9) },
  // 目標量 50〜65% の真ん中
  carbohydrateG: { label: "炭水化物", unit: "g", perMeal: gramsFromEnergyShare(57.5, 4) },
  fiberG: { label: "食物繊維", unit: "g", perMeal: perMeal(22, 18) },
  saltG: { label: "食塩", unit: "g", perMeal: perMeal(7.5, 6.5) },
  vitaminAUg: { label: "ビタミンA", unit: "µg", perMeal: perMeal(900, 700) },
  vitaminCMg: { label: "ビタミンC", unit: "mg", perMeal: perMeal(100, 100) },
  calciumMg: { label: "カルシウム", unit: "mg", perMeal: perMeal(750, 650) },
  // 女性は月経ありの値
  ironMg: { label: "鉄", unit: "mg", perMeal: perMeal(7.5, 10.5) },
} as const satisfies Record<NutrientKey, { label: string; unit: string; perMeal: number }>;

/** グラフに出す 3 つのまとまり。並びは画面の順 */
export const NUTRIENT_GROUPS = [
  {
    kind: "more",
    title: "しっかり摂りたい",
    note: "目安を超えるほどうれしい栄養",
    keys: ["proteinG", "fiberG"],
  },
  {
    kind: "range",
    title: "ちょうどよく",
    note: "多すぎても少なすぎてもいまいち",
    keys: ["energyKcal", "fatG", "carbohydrateG"],
  },
  {
    kind: "less",
    title: "控えめにしたい",
    note: "目安より少ないほど安心",
    keys: ["saltG"],
  },
] as const satisfies readonly {
  kind: NutrientKind;
  title: string;
  note: string;
  keys: readonly NutrientKey[];
}[];

/** 「ビタミン・ミネラル」にまとめて出す項目。多いほどよい読み方で、目安に届くものだけ出す */
export const MICRONUTRIENT_KEYS = [
  "vitaminCMg",
  "calciumMg",
  "ironMg",
  "vitaminAUg",
] as const satisfies readonly NutrientKey[];
