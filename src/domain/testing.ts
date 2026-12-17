// 仕様: docs/development/quality.md#テスト
// テストで使うレシピと単位の見本。テストのファイルからだけ使う。
import type { Ingredient, Recipe, Spoon, Unit } from "./recipe";

const LARGE_SPOON = { code: "大さじ", placement: "before", teaspoons: 3 } as const satisfies Spoon;
const SMALL_SPOON = { code: "小さじ", placement: "before", teaspoons: 1 } as const satisfies Spoon;

function spoonUnit(spoon: Spoon): Unit {
  return {
    code: spoon.code,
    scalable: true,
    placement: spoon.placement,
    amountStyle: "fraction",
    spoon: { teaspoons: spoon.teaspoons, large: LARGE_SPOON, small: SMALL_SPOON },
  };
}

export const UNITS = {
  g: { code: "g", scalable: true, placement: "after", amountStyle: "decimal", spoon: null },
  tablespoon: spoonUnit(LARGE_SPOON),
  teaspoon: spoonUnit(SMALL_SPOON),
  piece: { code: "個", scalable: true, placement: "after", amountStyle: "fraction", spoon: null },
  pinch: {
    code: "少々",
    scalable: false,
    placement: "after",
    amountStyle: "fraction",
    spoon: null,
  },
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
    photoUrl: null,
    createdAt: "2026-12-01T00:00:00+00:00",
    updatedAt: "2026-12-01T00:00:00+00:00",
    phases: [],
    changesFromSource: [],
    nutrition: null,
    pairs: [],
    changes: [],
    ...overrides,
  };
}
