// 仕様: docs/specs/screens.md#一覧
// 一覧の検索、絞り込み、並び替え。書き出したレシピをもとに画面の中で動かす。
import type { Category } from "./categories";
import type { Recipe } from "./recipe";

/** 並び順。よく見る順は全端末の閲覧数の合計で並べる */
export const SORT_ORDERS = [
  { id: "new", label: "新しい順" },
  { id: "old", label: "古い順" },
  { id: "views", label: "よく見る順" },
] as const;

export type SortOrder = (typeof SORT_ORDERS)[number]["id"];

export type ListQuery = {
  /** 検索の文字。空白で区切ると、どれも含むものに絞る */
  text: string;
  /** null なら全カテゴリー */
  category: Category | null;
  favoritesOnly: boolean;
  sort: SortOrder;
};

/** 一覧で使うレシピの項目。材料や手順は一覧の画面に送らない */
export type ListItem = Pick<
  Recipe,
  "id" | "title" | "category" | "mainFoods" | "tags" | "isFavorite" | "createdAt" | "updatedAt"
>;

/** カードに出すタグの数 */
export const CARD_TAG_COUNT = 2;

/** レシピから、一覧で使う項目だけを取り出す */
export function toListItem(recipe: Recipe): ListItem {
  const { id, title, category, mainFoods, tags, isFavorite, createdAt, updatedAt } = recipe;
  return { id, title, category, mainFoods, tags, isFavorite, createdAt, updatedAt };
}

/** カードに出すタグ。タグの表の順で、前から決まった数まで */
export function cardTags(tags: readonly string[]): string[] {
  return tags.slice(0, CARD_TAG_COUNT);
}

/** レシピの ID ごとの閲覧数。ないレシピは 0 回 */
export type ViewCounts = Readonly<Record<string, number>>;

const KATAKANA = /[ァ-ヶ]/g;
const KATAKANA_TO_HIRAGANA = 0x60;

/** 検索で比べる形にそろえる。全角と半角、大文字と小文字、カタカナとひらがなを区別しない */
export function normalizeForSearch(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(KATAKANA, (char) => String.fromCharCode(char.charCodeAt(0) - KATAKANA_TO_HIRAGANA));
}

function matchesText(item: ListItem, terms: readonly string[]): boolean {
  const targets = [item.title, ...item.mainFoods].map(normalizeForSearch);
  return terms.every((term) => targets.some((target) => target.includes(term)));
}

function newestFirst(a: ListItem, b: ListItem): number {
  return Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.id.localeCompare(b.id);
}

/** レシピの閲覧数を返す。まだ一度も開いていないレシピは 0 回 */
export function viewCountOf(viewCounts: ViewCounts, id: string): number {
  return viewCounts[id] ?? 0;
}

function compare(sort: SortOrder, viewCounts: ViewCounts) {
  const views = (item: ListItem) => viewCountOf(viewCounts, item.id);
  return (a: ListItem, b: ListItem): number => {
    if (sort === "old") return -newestFirst(a, b);
    if (sort === "views") return views(b) - views(a) || newestFirst(a, b);
    return newestFirst(a, b);
  };
}

/** 一覧に出すレシピを、検索、絞り込み、並び替えをして返す */
export function selectRecipes<T extends ListItem>(
  items: readonly T[],
  query: ListQuery,
  viewCounts: ViewCounts = {},
): T[] {
  const terms = normalizeForSearch(query.text).split(/\s+/).filter(Boolean);
  return items
    .filter((item) => query.category === null || item.category === query.category)
    .filter((item) => !query.favoritesOnly || item.isFavorite)
    .filter((item) => matchesText(item, terms))
    .sort(compare(query.sort, viewCounts));
}
