// 仕様: docs/development/quality.md#テスト
// テストで使うレシピと単位の見本。テストのファイルからだけ使う。
import type { Ingredient, Recipe, Unit } from "./recipe";

export const UNITS = {
  g: { code: "g", scalable: true, placement: "after", amountStyle: "decimal" },
  tablespoon: { code: "大さじ", scalable: true, placement: "before", amountStyle: "fraction" },
  piece: { code: "個", scalable: true, placement: "after", amountStyle: "fraction" },
  pinch: { code: "少々", scalable: false, placement: "after", amountStyle: "fraction" },
} as const satisfies Record<string, Unit>;

export function makeIngredient(overrides: Partial<Ingredient> = {}): Ingredient {
  return {
    no: 1,
    name: "鶏むね肉",
    amount: 300,
    amountMax: null,
    unit: UNITS.g,
    note: null,
    ...overrides,
  };
}

export function makeRecipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: "20261201-aaaa",
    title: "鶏むね肉の唐揚げ",
    summary: null,
    category: "main",
    sourceUrl: null,
    mainFoods: ["鶏肉"],
    tags: [],
    isFavorite: false,
    createdAt: "2026-12-01T00:00:00+00:00",
    updatedAt: "2026-12-01T00:00:00+00:00",
    phases: [],
    changesFromSource: [],
    ...overrides,
  };
}
