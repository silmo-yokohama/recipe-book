// 仕様: docs/specs/screens.md#ページの住所
// ページの住所。リンクを書く場所はどこもここを使う。
import { isCategory, type Category } from "./categories";

export const LIST_PATH = "/";

/** 一覧を開いたときに最初からかける絞り込み。住所の ?category= と ?tag= で渡す */
export type ListEntry = {
  category: Category | null;
  tags: string[];
};

const CATEGORY_PARAM = "category";
const TAG_PARAM = "tag";

/** 絞り込みをかけた一覧の住所。タグは ?tag= を重ねて渡す */
export function listPath(entry: Partial<ListEntry> = {}): string {
  const params = new URLSearchParams();
  if (entry.category) params.set(CATEGORY_PARAM, entry.category);
  for (const tag of entry.tags ?? []) params.append(TAG_PARAM, tag);
  const search = params.toString();
  return search ? `${LIST_PATH}?${search}` : LIST_PATH;
}

/** 一覧の住所の ? 以降から、最初の絞り込みを読む。知らないカテゴリーは無視する */
export function parseListEntry(search: string): ListEntry {
  const params = new URLSearchParams(search);
  const category = params.get(CATEGORY_PARAM);
  const tags = params.getAll(TAG_PARAM).filter((tag) => tag.trim() !== "");
  return {
    category: category !== null && isCategory(category) ? category : null,
    tags: [...new Set(tags)],
  };
}

/** 料理の詳細の住所 */
export function recipeDetailPath(id: string): string {
  return `/recipes/${encodeURIComponent(id)}`;
}

/** レシピ（材料と作り方）の住所 */
export function recipeStepsPath(id: string): string {
  return `${recipeDetailPath(id)}/recipe`;
}
