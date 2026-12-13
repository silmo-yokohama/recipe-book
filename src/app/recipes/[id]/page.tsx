// 仕様: docs/specs/screens.md#料理の詳細
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RecipeDetail } from "@/components/RecipeDetail";
import { getRecipe, recipeIdParams } from "@/data/catalog";

export const ensureStatic = "navigation";

export const generateStaticParams = recipeIdParams;

export async function generateMetadata({ params }: PageProps<"/recipes/[id]">): Promise<Metadata> {
  const recipe = await getRecipe((await params).id);
  return { title: recipe?.title };
}

export default async function DetailPage({ params }: PageProps<"/recipes/[id]">) {
  const recipe = await getRecipe((await params).id);
  if (!recipe) notFound();
  return <RecipeDetail recipe={recipe} />;
}
