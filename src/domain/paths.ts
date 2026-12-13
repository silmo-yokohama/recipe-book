// 仕様: docs/specs/screens.md#ページの住所
// ページの住所。リンクを書く場所はどこもここを使う。

export const LIST_PATH = "/";

/** 料理の詳細の住所 */
export function recipeDetailPath(id: string): string {
  return `/recipes/${encodeURIComponent(id)}`;
}

/** レシピ（材料と作り方）の住所 */
export function recipeStepsPath(id: string): string {
  return `${recipeDetailPath(id)}/recipe`;
}
