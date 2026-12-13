// 仕様: docs/specs/screens.md#レシピ
// 手順の文の中の {3}（名前と分量）と {3:name}（名前だけ）を読み取る。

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
