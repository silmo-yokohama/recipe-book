// 仕様: docs/specs/architecture.md#同じことを-2-か所に書かない
// カテゴリーの名前と絵の表。一覧の表紙、詳細のチップ、絞り込みのチップがこの表を見る。
// 色の値は src/app/globals.css の @theme にだけ書き、ここでは名前で指す。

/** 絵の SVG の座標の広さ。path はこの広さで描いてある */
export const CATEGORY_ICON_VIEW_BOX = "0 0 44 44";

/** 並びは絞り込みのチップの順 */
export const CATEGORIES = [
  {
    id: "main",
    label: "主菜",
    iconPath: "M8 26a14 7 0 0 0 28 0zM6 26h32M15 22c0-6 4-10 10-10s8 4 6 8M31 20l5-5",
  },
  { id: "side", label: "副菜", iconPath: "M10 34C8 18 20 8 36 8c0 16-10 28-26 26zM10 34l16-16" },
  {
    id: "soup",
    label: "汁物",
    iconPath: "M6 20h32a16 13 0 0 1-32 0zM16 15c-3-3 3-5 0-8M24 15c-3-3 3-5 0-8",
  },
  {
    id: "staple",
    label: "主食",
    iconPath: "M6 22h32a16 12 0 0 1-32 0zM10 22c3-8 21-8 24 0M16 38h12",
  },
  { id: "snack", label: "おつまみ", iconPath: "M12 8h20l-3 14a7 7 0 0 1-14 0zM22 29v8M15 37h14" },
  { id: "sweets", label: "おやつ", iconPath: "M12 34h20l-3-17H15zM15 17c0-6 14-6 14 0M22 11v-4" },
] as const;

export type CategoryInfo = (typeof CATEGORIES)[number];
export type Category = CategoryInfo["id"];

const CATEGORY_BY_ID = new Map<Category, CategoryInfo>(
  CATEGORIES.map((category) => [category.id, category]),
);

export function isCategory(value: string): value is Category {
  return CATEGORY_BY_ID.has(value as Category);
}

export function categoryInfo(id: Category): CategoryInfo {
  // 型で Category に絞っているので、表にないことはない
  return CATEGORY_BY_ID.get(id)!;
}

/** カテゴリーの色。globals.css の @theme の --color-category-（ID） を指す */
export function categoryColor(id: Category): string {
  return `var(--color-category-${id})`;
}
