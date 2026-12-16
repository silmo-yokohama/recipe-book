// 仕様: docs/specs/screens.md#栄養のグラフ
// 栄養の概算を 1 食の目安と比べ、グラフに出す言葉と位置を決める。
import {
  MICRONUTRIENT_KEYS,
  NUTRIENT_GROUPS,
  NUTRIENTS,
  type NutrientKind,
} from "./nutrition-reference";
import type { NutrientKey, Nutrition } from "./recipe";

/** 判定の色の分け方。good はよい、warn は気を付けたい、neutral はどちらでもない */
export type Tone = "good" | "warn" | "neutral";

export type Verdict = { label: string; tone: Tone };

/** 目安のあたりとする範囲（目安の何倍か） */
export const NEAR_REFERENCE = { low: 0.8, high: 1.2 } as const;

/** 目安の何倍かから、ひとことの判定を決める */
export function nutrientVerdict(kind: NutrientKind, ratio: number): Verdict {
  const high = ratio > NEAR_REFERENCE.high;
  const low = ratio < NEAR_REFERENCE.low;
  switch (kind) {
    case "more":
      if (ratio >= NEAR_REFERENCE.high) return { label: "たっぷり", tone: "good" };
      return low ? { label: "少なめ", tone: "neutral" } : { label: "目安どおり", tone: "good" };
    case "range":
      if (high) return { label: "多め", tone: "warn" };
      return low ? { label: "少なめ", tone: "neutral" } : { label: "ちょうどいい", tone: "good" };
    case "less":
      if (high) return { label: "多め", tone: "warn" };
      return low ? { label: "控えめ", tone: "good" } : { label: "目安くらい", tone: "neutral" };
  }
}

/** 棒の右の端が目安の何倍か */
const BAR_MAX_RATIO = 2;

/** グラフの棒での位置（%）。目安がちょうど真ん中に来て、目安の 2 倍で右の端に届く */
export function barPercent(ratio: number): number {
  return (Math.min(Math.max(ratio, 0), BAR_MAX_RATIO) / BAR_MAX_RATIO) * 100;
}

/** 棒の上の目安の位置（%）と、目安のあたりの帯の位置と幅（%） */
export const BAR_GUIDES = {
  reference: barPercent(1),
  near: {
    left: barPercent(NEAR_REFERENCE.low),
    width: barPercent(NEAR_REFERENCE.high) - barPercent(NEAR_REFERENCE.low),
  },
} as const;

/** 目安と比べた言い方。「目安の約1.5倍」「ほぼ目安どおり」「目安の約6割」 */
export function ratioText(ratio: number): string {
  if (ratio >= 1.15) return `目安の約${Math.round(ratio * 10) / 10}倍`;
  if (ratio > 0.85) return "ほぼ目安どおり";
  const tenths = Math.round(ratio * 10);
  return tenths === 0 ? "目安の1割未満" : `目安の約${tenths}割`;
}

export type NutrientRow = {
  key: NutrientKey;
  label: string;
  verdict: Verdict;
  /** 棒での位置（%） */
  percent: number;
  /** 量と、目安と比べた言い方。「26g（目安の約1.4倍）」 */
  detail: string;
};

export type NutrientGroupView = {
  kind: NutrientKind;
  title: string;
  note: string;
  rows: NutrientRow[];
};

function ratioOf(nutrition: Nutrition, key: NutrientKey): number {
  return nutrition.perServing[key] / NUTRIENTS[key].perMeal;
}

/** グラフの 3 つのまとまりを、出す形にする */
export function nutrientGroups(nutrition: Nutrition): NutrientGroupView[] {
  return NUTRIENT_GROUPS.map(({ kind, title, note, keys }) => ({
    kind,
    title,
    note,
    rows: keys.map((key) => {
      const ratio = ratioOf(nutrition, key);
      const { label, unit } = NUTRIENTS[key];
      return {
        key,
        label,
        verdict: nutrientVerdict(kind, ratio),
        percent: barPercent(ratio),
        detail: `${nutrition.perServing[key]}${unit}（${ratioText(ratio)}）`,
      };
    }),
  }));
}

/** ビタミンとミネラルのうち、目安に届くものの名前と判定。届くものがなければ空 */
export function richMicronutrients(nutrition: Nutrition): { key: NutrientKey; text: string }[] {
  return MICRONUTRIENT_KEYS.flatMap((key) => {
    const verdict = nutrientVerdict("more", ratioOf(nutrition, key));
    return verdict.tone === "good"
      ? [{ key, text: `${NUTRIENTS[key].label} ${verdict.label}` }]
      : [];
  });
}
