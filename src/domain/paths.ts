// 仕様: docs/specs/screens.md#ページの住所
// ページの住所。リンクを書く場所はどこもここを使う。
import { isCategory, type Category } from "./categories";

/** トップ */
export const TOP_PATH = "/";

/** 一覧。料理の詳細とレシピは、この下に料理の ID を付けた住所 */
export const LIST_PATH = "/dishes";

/** 一覧を開いたときに最初からかける絞り込み。住所の ?category=、?tag=、?favorites= で渡す */
export type ListEntry = {
  category: Category | null;
  tags: string[];
  /** お気に入りだけを出す */
  favoritesOnly: boolean;
};

const CATEGORY_PARAM = "category";
const TAG_PARAM = "tag";
const FAVORITES_PARAM = "favorites";
/** お気に入りだけを出すときの ?favorites= の値 */
const FAVORITES_ON = "1";

/** 絞り込みをかけた一覧の住所。タグは ?tag= を重ねて渡す */
export function listPath(entry: Partial<ListEntry> = {}): string {
  const params = new URLSearchParams();
  if (entry.category) params.set(CATEGORY_PARAM, entry.category);
  for (const tag of entry.tags ?? []) params.append(TAG_PARAM, tag);
  if (entry.favoritesOnly) params.set(FAVORITES_PARAM, FAVORITES_ON);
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
    favoritesOnly: params.get(FAVORITES_PARAM) === FAVORITES_ON,
  };
}

/** 料理の詳細の住所 */
export function recipeDetailPath(id: string): string {
  return `${LIST_PATH}/${encodeURIComponent(id)}`;
}

/** レシピ（材料と作り方）の住所 */
export function recipeStepsPath(id: string): string {
  return `${recipeDetailPath(id)}/recipe`;
}

/** 前の住所から今の住所へ移す決まり。next.config.ts の redirects に渡す形 */
export type PathRedirect = {
  source: string;
  destination: string;
  permanent: boolean;
  has?: { type: "query"; key: string }[];
};

/**
 * 前の住所を今の住所へ移す。料理の詳細とレシピは /recipes/… にあり、一覧は / に絞り込みを付けて開いていた。
 * 住所の ? 以降は、移した先へそのまま付く
 */
export function oldPathRedirects(): PathRedirect[] {
  return [
    { source: "/recipes/:path*", destination: `${LIST_PATH}/:path*`, permanent: true },
    ...[CATEGORY_PARAM, TAG_PARAM].map((key) => ({
      source: TOP_PATH,
      has: [{ type: "query" as const, key }],
      destination: LIST_PATH,
      permanent: true,
    })),
  ];
}
