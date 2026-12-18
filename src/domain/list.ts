// 仕様: docs/specs/screens.md#一覧
// 一覧の検索、絞り込み、並び替え。書き出したレシピをもとに画面の中で動かす。
import type { Category } from "./categories";
import type { Recipe } from "./recipe";
import { matchesTags, tagGroups, type Tag } from "./tags";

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
  /** 選んだタグの名前。同じ種類はどれか 1 つ、ちがう種類はどれにも合うものに絞る */
  tags: readonly string[];
  sort: SortOrder;
};

/** 一覧で使うレシピの項目。材料や手順は一覧の画面に送らない */
export type ListItem = Pick<
  Recipe,
  | "id"
  | "title"
  | "category"
  | "mainFoods"
  | "tags"
  | "isFavorite"
  | "photoUrl"
  | "createdAt"
  | "updatedAt"
>;

/** カードに出すタグの数 */
export const CARD_TAG_COUNT = 2;

/** レシピから、一覧で使う項目だけを取り出す */
export function toListItem(recipe: Recipe): ListItem {
  const { id, title, category, mainFoods, tags, isFavorite, photoUrl, createdAt, updatedAt } =
    recipe;
  return { id, title, category, mainFoods, tags, isFavorite, photoUrl, createdAt, updatedAt };
}

/** カードに出すタグの名前。タグの表の順で、前から決まった数まで */
export function cardTags(tags: readonly Tag[]): string[] {
  return tags.slice(0, CARD_TAG_COUNT).map((tag) => tag.name);
}

/** 検索の欄の下に出す食材の候補。name は食材、count はその食材を使う料理の数 */
export type FoodSuggestion = { name: string; count: number };

/**
 * 主な食材を、使う料理の多い順に並べる（同じ数なら名前の順）。
 * 検索の文字があれば、それを含む食材だけにする
 */
export function foodSuggestions(items: readonly ListItem[], text: string): FoodSuggestion[] {
  const counts = new Map<string, number>();
  for (const item of items) {
    for (const food of new Set(item.mainFoods)) counts.set(food, (counts.get(food) ?? 0) + 1);
  }
  const term = normalizeForSearch(text.trim());
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .filter(({ name }) => normalizeForSearch(name).includes(term))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ja"));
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
  const groups = tagGroups(items);
  return items
    .filter((item) => query.category === null || item.category === query.category)
    .filter((item) => !query.favoritesOnly || item.isFavorite)
    .filter((item) => matchesTags(item.tags, query.tags, groups))
    .filter((item) => matchesText(item, terms))
    .sort(compare(query.sort, viewCounts));
}

/**
 * 一覧で一度に出す品数。「もっと見る」を押すたびに、この数ずつ足す。
 * カードは 2 列なので、行が半端にならないよう偶数にする
 */
export const LIST_PAGE_SIZE = 20;

/** どの条件のときに、何品まで出すことにしたか */
export type ShowLimit = { key: string; count: number };

/**
 * 検索、絞り込み、並び順をひとつの文字にまとめる。
 * これが変わったら、出す数を最初の数に戻す。結果の変わらない違い（前後の空白、タグを選んだ順）は同じにする
 */
export function listQueryKey(query: ListQuery): string {
  const tags = [...query.tags].sort();
  return JSON.stringify([query.text.trim(), query.category, query.favoritesOnly, tags, query.sort]);
}

/**
 * 条件が変わったら、広げた数を捨てる（null）。同じ条件ならそのまま返す。
 * 捨てずに持っていると、条件を変えて元に戻したときに前に広げた数が戻ってしまうため
 */
export function keepLimit(limit: ShowLimit | null, key: string): ShowLimit | null {
  return limit !== null && limit.key === key ? limit : null;
}

/** 今の条件で出す数。条件が、もっと見るを押したときと違えば最初の数に戻す */
export function shownCount(limit: ShowLimit | null, key: string): number {
  return limit !== null && limit.key === key ? limit.count : LIST_PAGE_SIZE;
}

/** もっと見るを押したあとの、出す数 */
export function showMore(limit: ShowLimit | null, key: string): ShowLimit {
  return { key, count: shownCount(limit, key) + LIST_PAGE_SIZE };
}
