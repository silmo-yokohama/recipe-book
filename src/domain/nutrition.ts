// 仕様: docs/specs/screens.md#栄養のグラフ
// 栄養の概算を 1 食の目安と比べ、グラフに出す言葉と位置を決める。
import {
  NUTRIENT_EFFECTS,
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

/** メーターの右の端（レーダーのいちばん外）が目安の何倍か */
const GAUGE_MAX_RATIO = 2;

/**
 * メーターとレーダーでの位置（0〜1）。目安がちょうど 0.5 に来て、目安の 2 倍で 1 に届く。
 * 2 倍を超えても 1 で止める
 */
export function gaugePosition(ratio: number): number {
  return Math.min(Math.max(ratio, 0), GAUGE_MAX_RATIO) / GAUGE_MAX_RATIO;
}

/** メーターに塗る区間。from と to は位置（0〜1）で、good はよい範囲、warn は気を付けたい範囲 */
export type GaugeZone = { from: number; to: number; tone: "good" | "warn" };

const NEAR_FROM = gaugePosition(NEAR_REFERENCE.low);
const NEAR_TO = gaugePosition(NEAR_REFERENCE.high);

/** 読み方ごとの、メーターに塗る区間。判定（nutrientVerdict）と同じ境目で塗る */
export const GAUGE_ZONES: Record<NutrientKind, readonly GaugeZone[]> = {
  more: [{ from: NEAR_FROM, to: 1, tone: "good" }],
  range: [{ from: NEAR_FROM, to: NEAR_TO, tone: "good" }],
  less: [
    { from: 0, to: NEAR_FROM, tone: "good" },
    { from: NEAR_TO, to: 1, tone: "warn" },
  ],
};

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
  kind: NutrientKind;
  verdict: Verdict;
  /** メーターとレーダーでの位置（0〜1） */
  position: number;
  ring: RingView;
  /** 量。「26g」 */
  amount: string;
  /** 目安と比べた言い方。「目安の約1.4倍」 */
  ratio: string;
  /** 量と、目安と比べた言い方。「26g（目安の約1.4倍）」 */
  detail: string;
  /** 丸を押すと出す、体の中でのはたらき。ないものは null */
  effect: string | null;
};

/** メーターとレーダーのまとまりは見出しなし、丸いメーターのまとまりは見出し付き */
export type NutrientGroupView =
  | { chart: "gauge"; rows: NutrientRow[] }
  | { chart: "ring"; title: string; note: string; rows: NutrientRow[] };

function ratioOf(nutrition: Nutrition, key: NutrientKey): number {
  return nutrition.perServing[key] / NUTRIENTS[key].perMeal;
}

function nutrientRow(nutrition: Nutrition, key: NutrientKey): NutrientRow {
  const ratio = ratioOf(nutrition, key);
  const nutrient: { label: string; short?: string; kind: NutrientKind; unit: string } =
    NUTRIENTS[key];
  const { label, kind, unit } = nutrient;
  const amount = `${nutrition.perServing[key]}${unit}`;
  return {
    key,
    label,
    short: nutrient.short ?? label,
    kind,
    verdict: nutrientVerdict(kind, ratio),
    position: gaugePosition(ratio),
    ring: ringView(ratio),
    amount,
    ratio: ratioText(ratio),
    detail: `${amount}（${ratioText(ratio)}）`,
    effect: NUTRIENT_EFFECTS[key] ?? null,
  };
}

/** グラフのまとまりを、出す形にする */
export function nutrientGroups(nutrition: Nutrition): NutrientGroupView[] {
  return NUTRIENT_GROUPS.map((group) => {
    const rows = group.keys.map((key) => nutrientRow(nutrition, key));
    return group.chart === "gauge"
      ? { chart: "gauge", rows }
      : { chart: "ring", title: group.title, note: group.note, rows };
  });
}
