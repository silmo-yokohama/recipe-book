// 仕様: docs/specs/screens.md#料理の詳細
import Link from "next/link";
import { categoryColor, categoryInfo } from "@/domain/categories";
import { formatMonthDay } from "@/domain/dates";
import { LIST_PATH, recipeStepsPath } from "@/domain/paths";
import type { Recipe } from "@/domain/recipe";
import { sourceSiteName } from "@/domain/source";
import { BackLink } from "./BackLink";
import { CategoryCover } from "./CategoryCover";
import { ForwardIcon, StarIcon } from "./icons";
import { Pill } from "./Pill";
import { BORDER, HEADING, PRESSABLE } from "./styles";
import { ViewCounter } from "./ViewCounter";

export function RecipeDetail({ recipe }: { recipe: Recipe }) {
  return (
    <>
      <BackLink
        href={LIST_PATH}
        right={
          recipe.isFavorite && (
            <span
              className={`flex h-8.5 items-center gap-1.5 rounded-[17px] bg-cream px-3 text-[13px] font-bold ${BORDER}`}
            >
              <StarIcon />
              お気に入り
            </span>
          )
        }
      >
        もどる
      </BackLink>
      <div className="mx-4 mt-1">
        <CategoryCover category={recipe.category} variant="hero" />
      </div>
      <section className="flex flex-col gap-3 px-5 pt-7.5">
        <div className="flex items-center gap-2">
          <Pill color={categoryColor(recipe.category)}>{categoryInfo(recipe.category).label}</Pill>
          <Pill color="var(--color-blueberry)" inverted>
            {formatMonthDay(recipe.updatedAt)} 更新
          </Pill>
        </div>
        <h1 className={`m-0 text-[26px] leading-[1.35] ${HEADING}`}>{recipe.title}</h1>
        {recipe.tags.length > 0 && (
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {recipe.tags.map((tag) => (
              <li
                key={tag}
                className={`flex h-8.5 items-center rounded-[17px] bg-white px-3 text-[13px] font-bold ${BORDER}`}
              >
                #{tag}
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
    </>
  );
}
