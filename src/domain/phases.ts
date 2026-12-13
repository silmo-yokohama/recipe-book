// 仕様: docs/specs/screens.md#レシピ
import type { Phase, Step } from "./recipe";

/** globals.css の @theme にある --color-stage-1 から --color-stage-（この数） までを順に使う */
const STAGE_COLOR_COUNT = 4;

/** 大きな区切りの色。何番目の区切りか（0 から）で決め、色が足りなければ最初の色に戻る */
export function stageColor(index: number): string {
  return `var(--color-stage-${(index % STAGE_COLOR_COUNT) + 1})`;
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

export type StageGroup<T> = {
  /** 大きな区切りの名前（下ごしらえ、調理 など） */
  name: string;
  color: string;
  /** その中の小さな区切り。並びはレシピのまま */
  phases: T[];
};

/** 続けて並ぶ同じ大きな区切りのフェーズを 1 つにまとめる。同じ区切りが離れて出てくる形は読み出しの層で止める */
export function groupByStage<T extends Pick<Phase, "stage">>(
  phases: readonly T[],
): StageGroup<T>[] {
  const groups: StageGroup<T>[] = [];
  for (const phase of phases) {
    const last = groups.at(-1);
    if (last?.name === phase.stage) {
      last.phases.push(phase);
    } else {
      groups.push({ name: phase.stage, color: stageColor(groups.length), phases: [phase] });
    }
  }
  return groups;
}

/**
 * 材料の欄に出す区切り。材料のない小さな区切りと、材料が 1 つもない大きな区切り（盛り付けだけ など）は除く。
 * 色は作り方の欄とそろえるため、除く前の区切りの順で決める
 */
export function ingredientGroups<T extends Pick<Phase, "stage" | "ingredients">>(
  phases: readonly T[],
): StageGroup<T>[] {
  return groupByStage(phases)
    .map((stage) => ({
      ...stage,
      phases: stage.phases.filter((phase) => phase.ingredients.length > 0),
    }))
    .filter((stage) => stage.phases.length > 0);
}

/** 小さな区切りの見出しを出すか。大きな区切りと同じ名前（盛り付け の中の 盛り付け など）なら出さない */
export function showsPhaseName(stage: StageGroup<unknown>, phase: Pick<Phase, "name">): boolean {
  return phase.name !== stage.name;
}
