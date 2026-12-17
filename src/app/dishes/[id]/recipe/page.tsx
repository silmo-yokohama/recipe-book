// 仕様: docs/specs/screens.md#レシピ
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { ChangeHistory } from "@/components/ChangeHistory";
import { CopyDishButton } from "@/components/CopyDishButton";
import { RecipeHowTo } from "@/components/RecipeHowTo";
import { SourceChanges } from "@/components/SourceChanges";
import { getRecipe, recipeIdParams } from "@/data/catalog";
import { recipeDetailPath, recipeStepsPath } from "@/domain/paths";

export const ensureStatic = "navigation";

export const generateStaticParams = recipeIdParams;

export async function generateMetadata({
  params,
}: PageProps<"/dishes/[id]/recipe">): Promise<Metadata> {
  const recipe = await getRecipe((await params).id);
  return { title: recipe && `${recipe.title}の作り方` };
}

export default async function RecipePage({ params }: PageProps<"/dishes/[id]/recipe">) {
  const recipe = await getRecipe((await params).id);
  if (!recipe) notFound();
  return (
    <div className="pb-10">
      <BackLink
        href={recipeDetailPath(recipe.id)}
        right={<CopyDishButton title={recipe.title} path={recipeStepsPath(recipe.id)} />}
      >
        料理の詳細
      </BackLink>
      <RecipeHowTo title={recipe.title} phases={recipe.phases} />
      <SourceChanges changes={recipe.changesFromSource} />
      <ChangeHistory recipe={recipe} />
    </div>
  );
}
