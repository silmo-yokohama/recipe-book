// 仕様: docs/specs/screens.md#栄養のグラフ
// 栄養の概算を 1 食の目安と比べ、グラフに出す言葉と位置を決める。
import {
  NUTRIENT_EFFECTS,
  NUTRIENT_GROUPS,
  NUTRIENTS,
  type NutrientChart,
  type NutrientKind,
} from "./nutrition-reference";
import type { NutrientKey, Nutrition } from "./recipe";

/** 判定の色の分け方。good はよい、warn は気を付けたい、neutral はどちらでもない */
export type Tone = "good" | "warn" | "neutral";

export type Verdict = { label: string; tone: Tone };

/** 目安のあたりとする範囲（目安の何倍か） */
export const NEAR_REFERENCE = { low: 0.8, high: 1.2 } as const;

/** 多いほどよい栄養が、目安に届いたか、目安より多いか */
type MoreLevel = { enough: boolean; over: boolean };

function moreLevel(ratio: number): MoreLevel {
  return { enough: ratio >= NEAR_REFERENCE.low, over: ratio >= NEAR_REFERENCE.high };
}

/** 目安の何倍かから、ひとことの判定を決める */
export function nutrientVerdict(kind: NutrientKind, ratio: number): Verdict {
  const high = ratio > NEAR_REFERENCE.high;
  const low = ratio < NEAR_REFERENCE.low;
  switch (kind) {
    case "more": {
      const { enough, over } = moreLevel(ratio);
      if (over) return { label: "たっぷり", tone: "good" };
      return enough ? { label: "目安どおり", tone: "good" } : { label: "少なめ", tone: "neutral" };
    }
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

/** 目安と比べた量の言い分け。何倍か、ほぼ目安どおりか、何割か */
type RatioWords = { times: number } | { near: true } | { tenths: number };

function ratioWords(ratio: number): RatioWords {
  if (ratio >= 1.15) return { times: Math.round(ratio * 10) / 10 };
  if (ratio > 0.85) return { near: true };
  return { tenths: Math.round(ratio * 10) };
}

/** 目安と比べた言い方。「目安の約1.5倍」「ほぼ目安どおり」「目安の約6割」 */
export function ratioText(ratio: number): string {
  const words = ratioWords(ratio);
  if ("times" in words) return `目安の約${words.times}倍`;
  if ("near" in words) return "ほぼ目安どおり";
  return words.tenths === 0 ? "目安の1割未満" : `目安の約${words.tenths}割`;
}

/** 丸いメーターで「わずか」とする境目。目安の 1 割に届かなければ「わずか」 */
const RING_SLIGHT_RATIO = 0.1;

/** 丸いメーターの真ん中に出す短い言い方。「1.5倍」「目安」「6割」「わずか」 */
export function ringAmountText(ratio: number): string {
  if (ratio < RING_SLIGHT_RATIO) return "わずか";
  const words = ratioWords(ratio);
  if ("times" in words) return `${words.times}倍`;
  if ("near" in words) return "目安";
  return `${words.tenths}割`;
}

/**
 * 丸いメーターの見た目。輪がひと回りで目安。
 * enough（目安に届くと輪の色が変わる）と over（目安より多いと輪の中に色が付く）は、
 * 多いほどよい栄養の判定と同じ決まりで決める
 */
export type RingView = MoreLevel & {
  /** 輪が埋まる割合（0〜1） */
  fraction: number;
  /** 真ん中に出す短い言い方 */
  amount: string;
};

export function ringView(ratio: number): RingView {
  return {
    fraction: Math.min(Math.max(ratio, 0), 1),
    ...moreLevel(ratio),
    amount: ringAmountText(ratio),
  };
}

export type NutrientRow = {
  key: NutrientKey;
  label: string;
  /** 丸いメーターの下に出す短い名前 */
  short: string;
  verdict: Verdict;
  /** 棒での位置（%） */
  percent: number;
  ring: RingView;
  /** 量と、目安と比べた言い方。「26g（目安の約1.4倍）」 */
  detail: string;
  /** 丸を押すと出す、体の中でのはたらき。ないものは null */
  effect: string | null;
};

export type NutrientGroupView = {
  kind: NutrientKind;
  chart: NutrientChart;
  title: string;
  note: string;
  rows: NutrientRow[];
};

function ratioOf(nutrition: Nutrition, key: NutrientKey): number {
  return nutrition.perServing[key] / NUTRIENTS[key].perMeal;
}

/** グラフのまとまりを、出す形にする */
export function nutrientGroups(nutrition: Nutrition): NutrientGroupView[] {
  return NUTRIENT_GROUPS.map(({ kind, chart, title, note, keys }) => ({
    kind,
    chart,
    title,
    note,
    rows: keys.map((key) => {
      const ratio = ratioOf(nutrition, key);
      const nutrient: { label: string; short?: string; unit: string } = NUTRIENTS[key];
      const { label, unit } = nutrient;
      return {
        key,
        label,
        short: nutrient.short ?? label,
        verdict: nutrientVerdict(kind, ratio),
        percent: barPercent(ratio),
        ring: ringView(ratio),
        detail: `${nutrition.perServing[key]}${unit}（${ratioText(ratio)}）`,
        effect: NUTRIENT_EFFECTS[key] ?? null,
      };
    }),
  }));
}
