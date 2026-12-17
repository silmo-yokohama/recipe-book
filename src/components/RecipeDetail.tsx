// 仕様: docs/specs/screens.md#料理の詳細
import Link from "next/link";
import { categoryColor, categoryInfo } from "@/domain/categories";
import { recipeDateLine } from "@/domain/dates";
import { LIST_PATH, listPath, recipeDetailPath, recipeStepsPath } from "@/domain/paths";
import type { Recipe } from "@/domain/recipe";
import { sourceSiteName } from "@/domain/source";
import { BackLink } from "./BackLink";
import { CategoryCover } from "./CategoryCover";
import { CopyDishButton } from "./CopyDishButton";
import { ForwardIcon, StarIcon } from "./icons";
import { NutritionChart } from "./NutritionChart";
import { PairedRecipes } from "./PairedRecipes";
import { Pill } from "./Pill";
import { BADGE_SHAPE, BAR_BADGE_SHAPE, BORDER, HEADING, PRESSABLE } from "./styles";
import { RecentRecorder } from "./RecentRecorder";
import { RecipePhoto } from "./RecipePhoto";
import { ViewCounter } from "./ViewCounter";

export function RecipeDetail({ recipe }: { recipe: Recipe }) {
  return (
    <>
      <BackLink
        href={LIST_PATH}
        right={
          <div className="flex items-center gap-1">
            {recipe.isFavorite && (
              <span className={`shrink-0 gap-1.5 bg-cream whitespace-nowrap ${BAR_BADGE_SHAPE}`}>
                <StarIcon />
                お気に入り
              </span>
            )}
            <CopyDishButton title={recipe.title} path={recipeDetailPath(recipe.id)} />
          </div>
        }
      >
        もどる
      </BackLink>
      <div className="mx-4 mt-1">
        {recipe.photoUrl ? (
          <RecipePhoto url={recipe.photoUrl} title={recipe.title} />
        ) : (
          <CategoryCover category={recipe.category} variant="hero" />
        )}
      </div>
      <section className="flex flex-col gap-3 px-5 pt-7.5">
        <div className="flex items-center gap-2">
          <Pill color={categoryColor(recipe.category)}>{categoryInfo(recipe.category).label}</Pill>
          <Pill color="var(--color-blueberry)" inverted>
            {recipeDateLine(recipe)}
          </Pill>
        </div>
        <h1 className={`m-0 text-[26px] leading-[1.35] ${HEADING}`}>{recipe.title}</h1>
        {recipe.tags.length > 0 && (
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {recipe.tags.map((tag) => (
              <li key={tag.name}>
                <Link
                  href={listPath({ tags: [tag.name] })}
                  aria-label={`${tag.name}のタグで一覧をしぼる`}
                  className={`bg-white text-ink no-underline shadow-pop-2 ${BADGE_SHAPE} ${PRESSABLE}`}
                >
                  #{tag.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {recipe.summary && <p className="mt-1 mb-0">{recipe.summary}</p>}
        <dl className="m-0 grid grid-cols-[80px_minmax(0,1fr)] gap-y-1.5 text-sm">
          <dt className="text-muted">主な食材</dt>
          <dd className="m-0 font-bold">{recipe.mainFoods.join("・")}</dd>
          {recipe.sourceUrl && (
            <>
              <dt className="text-muted">元のレシピ</dt>
              <dd className="m-0">
                <a
                  href={recipe.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold underline"
                >
                  {sourceSiteName(recipe.sourceUrl)}
                </a>
              </dd>
            </>
          )}
        </dl>
      </section>
      {recipe.nutrition && <NutritionChart nutrition={recipe.nutrition} />}
      {recipe.pairs.length > 0 && <PairedRecipes pairs={recipe.pairs} />}
      <div className="flex-1" />
      <div className="sticky bottom-0 mt-7.5 border-t-2 border-ink bg-paper px-4 pt-3.5 pb-5.5">
        <Link
          href={recipeStepsPath(recipe.id)}
          className={`flex h-14 items-center justify-center gap-2 rounded-[28px] bg-tomato text-[17px] font-bold text-white shadow-pop-4 ${BORDER} ${PRESSABLE}`}
        >
          作り方を見る
          <ForwardIcon />
        </Link>
      </div>
      <ViewCounter recipeId={recipe.id} />
      <RecentRecorder recipeId={recipe.id} />
    </>
  );
}
