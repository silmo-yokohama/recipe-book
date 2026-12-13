// 仕様: docs/specs/screens.md#レシピ
// 手順の文の中の {3}（名前と分量）と {3:name}（名前だけ）を読み取り、選んだ人数の文にする。
import { formatAmount } from "./amount";
import type { Ingredient, Phase } from "./recipe";

export type StepPart =
  | { kind: "text"; text: string }
  | {
      kind: "ingredient";
      /** 材料の番号 */
      no: number;
      /** 分量も差し込むか。{3} なら true、{3:name} なら false */
      withAmount: boolean;
    };

const INGREDIENT_REFERENCE = /\{(\d+)(:name)?\}/g;

/** 手順の文を、そのままの文字と、材料の差し込みに分ける */
export function parseStepText(text: string): StepPart[] {
  const parts: StepPart[] = [];
  let cursor = 0;
  for (const match of text.matchAll(INGREDIENT_REFERENCE)) {
    if (match.index > cursor) parts.push({ kind: "text", text: text.slice(cursor, match.index) });
    parts.push({ kind: "ingredient", no: Number(match[1]), withAmount: match[2] === undefined });
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) parts.push({ kind: "text", text: text.slice(cursor) });
  return parts;
}

/** 手順を画面に出すときの切れ目。材料の部分は目立たせる */
export type StepSegment = { kind: "text" | "ingredient"; text: string };

/** 材料を番号で引けるようにする。番号はレシピ全体で重ならない（読み出しの層で確かめてある） */
export function ingredientsByNumber(phases: readonly Phase[]): Map<number, Ingredient> {
  return new Map(
    phases.flatMap((phase) => phase.ingredients.map((ingredient) => [ingredient.no, ingredient])),
  );
}

/** 手順の文に、選んだ人数での材料の名前と分量を差し込む。例: {3} は「水 250ml」、{3:name} は「水」 */
export function renderStep(
  text: string,
  ingredients: ReadonlyMap<number, Ingredient>,
  servings: number,
): StepSegment[] {
  return parseStepText(text).map((part) => {
    if (part.kind === "text") return part;
    const ingredient = ingredients.get(part.no);
    if (!ingredient) throw new Error(`手順が指す材料がない: ${part.no}`);
    const label = part.withAmount
      ? `${ingredient.name} ${formatAmount(ingredient, servings)}`
      : ingredient.name;
    return { kind: "ingredient", text: label };
  });
}
