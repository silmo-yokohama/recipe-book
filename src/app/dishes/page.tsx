// 仕様: docs/specs/screens.md#一覧
import { RecipeList } from "@/components/RecipeList";
import { getAllRecipes } from "@/data/catalog";
import { toListItem } from "@/domain/list";

export const ensureStatic = "navigation";

export default async function ListPage() {
  const recipes = await getAllRecipes();
  return <RecipeList items={recipes.map(toListItem)} />;
}
