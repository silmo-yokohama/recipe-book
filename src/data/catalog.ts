// 仕様: docs/specs/architecture.md#ページの作り方
// ページを組み立てるときに使うレシピ。Supabase を読むのは組み立てのときだけにし、
// 読んだ結果をページのあいだで使い回す。
import { cacheLife } from "next/cache";
import type { Recipe } from "@/domain/recipe";
import { loadRecipes } from "./recipes";

/**
 * レシピが 1 件もないときに、組み立ての決まりのために置く ID。
 * 動的な住所のページは、組み立てる ID を 1 つ以上返さないとビルドが止まる。この ID のページは「見つからない」になる
 */
export const NO_RECIPE_ID = "_";

/** 全部のレシピを、新しい順に返す */
export async function getAllRecipes(): Promise<Recipe[]> {
  "use cache";
  // レシピは登録や修正のあとに組み立て直して出す。開くたびに読み直さないよう、一番長く使い回す
  cacheLife("max");
  return loadRecipes();
}

/** ID のレシピを返す。なければ null */
export async function getRecipe(id: string): Promise<Recipe | null> {
  const recipes = await getAllRecipes();
  return recipes.find((recipe) => recipe.id === id) ?? null;
}

/** レシピのページを組み立てる ID の一覧（generateStaticParams に渡す形） */
export async function recipeIdParams(): Promise<{ id: string }[]> {
  const recipes = await getAllRecipes();
  if (recipes.length === 0) return [{ id: NO_RECIPE_ID }];
  return recipes.map((recipe) => ({ id: recipe.id }));
}
