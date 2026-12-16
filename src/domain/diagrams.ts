// 仕様: docs/specs/screens.md#手順の図解
// 手順の図解の決まり。切り方の名前から描き方を選び、流れの図の区間の長さを決める。
import { roundToTenth } from "./amount";
import type { FlowSegment } from "./recipe";

/** 描き方を用意している切り方。名前の言い方の違い（千切り と せん切り など）はここでそろえる */
const CUT_PATTERNS = {
  輪切り: "ring",
  半月切り: "half-moon",
  いちょう切り: "ginkgo",
  薄切り: "slice",
  斜め切り: "diagonal",
  せん切り: "julienne",
  千切り: "julienne",
  細切り: "julienne",
  みじん切り: "mince",
  くし切り: "wedge",
  くし形切り: "wedge",
  角切り: "dice",
  さいの目切り: "dice",
} as const;

export type CutPattern = (typeof CUT_PATTERNS)[keyof typeof CUT_PATTERNS];

/** 繊維の向き。沿って切るか、断つように切るか */
export type FiberDirection = "along" | "across";

export type CutStyle = {
  /** 描き方。用意していない切り方なら null（名前だけを出す） */
  pattern: CutPattern | null;
  /** かっこの中の添え書き（繊維に沿って など）。なければ null */
  note: string | null;
  fiber: FiberDirection | null;
};

/** 切り方の名前（「薄切り（繊維に沿って）」など）から描き方を選ぶ */
export function cutStyle(name: string): CutStyle {
  const match = /^(.*?)\s*[（(](.+)[）)]\s*$/.exec(name);
  const base = (match?.[1] ?? name).trim();
  const note = match?.[2].trim() ?? null;
  const pattern = Object.hasOwn(CUT_PATTERNS, base)
    ? CUT_PATTERNS[base as keyof typeof CUT_PATTERNS]
    : null;
  let fiber: FiberDirection | null = null;
  if (note !== null && note.includes("繊維")) {
    fiber = /沿/.test(note) ? "along" : /直角|断/.test(note) ? "across" : null;
  }
  return { pattern, note, fiber };
}

/** 流れの図で、1 区間に必ず取る幅（%）。短い区間でも色の帯が見えるように */
export const MIN_SEGMENT_PERCENT = 12;

export type FlowBar = FlowSegment & {
  /** 帯全体に占める幅（%）。合わせると 100 */
  percent: number;
};

/** 流れの区間を、かかる分数に合わせた幅の帯にする。短い区間も最低限の幅を取る */
export function flowBars(segments: readonly FlowSegment[]): FlowBar[] {
  const total = totalMinutes(segments);
  const floor = Math.min(MIN_SEGMENT_PERCENT, 100 / segments.length);
  const rest = 100 - floor * segments.length;
  return segments.map((segment) => ({
    ...segment,
    percent: floor + (rest * segment.minutes) / total,
  }));
}

/** 流れ全体の分数 */
export function totalMinutes(segments: readonly FlowSegment[]): number {
  return segments.reduce((sum, segment) => sum + segment.minutes, 0);
}

/** 分数の言い方。小数第 1 位に丸める（「0.9分」「12.5分」） */
export function formatMinutes(minutes: number): string {
  return `${roundToTenth(minutes)}分`;
}
