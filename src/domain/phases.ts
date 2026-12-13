// 仕様: docs/specs/screens.md#レシピ
import type { Phase, Step } from "./recipe";

/** globals.css の @theme にある --color-phase-1 から --color-phase-（この数） までを順に使う */
const PHASE_COLOR_COUNT = 4;

/** フェーズの色。何番目のフェーズか（0 から）で決め、色が足りなければ最初の色に戻る */
export function phaseColor(index: number): string {
  return `var(--color-phase-${(index % PHASE_COLOR_COUNT) + 1})`;
}

export type NumberedStep = Step & {
  /** レシピ全体で通した手順の番号（1 から） */
  number: number;
};

export type NumberedPhase = Omit<Phase, "steps"> & { steps: NumberedStep[] };

/** 手順に、フェーズをまたいで通しの番号を付ける */
export function numberSteps(phases: readonly Phase[]): NumberedPhase[] {
  let number = 0;
  return phases.map((phase) => ({
    ...phase,
    steps: phase.steps.map((step) => ({ ...step, number: ++number })),
  }));
}
