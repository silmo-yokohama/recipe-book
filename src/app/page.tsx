// 仕様: docs/specs/screens.md#トップ
import { TopPage } from "@/components/TopPage";
import { getAllRecipes } from "@/data/catalog";
import { toListItem } from "@/domain/list";
import { lastUpdated, updateLog } from "@/domain/top";

export const ensureStatic = "navigation";

export default async function HomePage() {
  const recipes = await getAllRecipes();
  return (
    <TopPage
      items={recipes.map(toListItem)}
      log={updateLog(recipes)}
      lastUpdated={lastUpdated(recipes)}
    />
  );
}
