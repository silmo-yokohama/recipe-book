// 仕様: docs/specs/screens.md#料理の詳細
import Link from "next/link";
import { categoryColor, categoryInfo } from "@/domain/categories";
import { recipeDetailPath } from "@/domain/paths";
import type { PairedRecipe } from "@/domain/recipe";
import { CategoryIcon } from "./icons";
import { BORDER, HEADING, PRESSABLE } from "./styles";

/** 料理の詳細の、合わせやすい料理へのリンク */
export function PairedRecipes({ pairs }: { pairs: PairedRecipe[] }) {
  return (
    <section className="mx-4 mt-7.5 flex flex-col gap-3">
      <h2 className={`mx-1 my-0 text-xl ${HEADING}`}>いっしょに作るなら</h2>
      {pairs.map((pair) => (
        <Link
          key={pair.id}
          href={recipeDetailPath(pair.id)}
          className={`flex gap-3 rounded-[20px] bg-white p-3 text-ink shadow-pop-3 ${BORDER} ${PRESSABLE}`}
        >
          <div
            className={`flex size-17 shrink-0 items-center justify-center rounded-[14px] ${BORDER}`}
            style={{ backgroundColor: categoryColor(pair.category) }}
          >
            <CategoryIcon category={pair.category} size={36} strokeWidth={2.5} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-xs font-bold text-muted">
              {categoryInfo(pair.category).label}
            </span>
            <span className="text-[15px] leading-[1.4] font-bold">{pair.title}</span>
            <span className="text-[13px] leading-normal text-ink-soft">{pair.reason}</span>
          </div>
        </Link>
      ))}
    </section>
  );
}
