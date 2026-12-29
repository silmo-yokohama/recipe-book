// 仕様: docs/specs/screens.md#料理の詳細
import Link from "next/link";
import { categoryInfo } from "@/domain/categories";
import { recipeDetailPath } from "@/domain/paths";
import type { PairedRecipe } from "@/domain/recipe";
import { DishCover } from "./DishCover";
import { BORDER, PRESSABLE } from "./styles";

/** 「いっしょに作るなら」の 1 品 */
export function PairCard({ pair }: { pair: PairedRecipe }) {
  return (
    <Link
      href={recipeDetailPath(pair.id)}
      className={`flex gap-3 rounded-[20px] bg-white p-3 text-ink shadow-pop-3 ${BORDER} ${PRESSABLE}`}
    >
      <DishCover
        category={pair.category}
        photoUrl={pair.photoUrl}
        title={pair.title}
        variant="pair"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-xs font-bold text-muted">{categoryInfo(pair.category).label}</span>
        <span className="text-[15px] leading-[1.4] font-bold">{pair.title}</span>
        <span className="text-[13px] leading-normal text-ink-soft">{pair.reason}</span>
      </div>
    </Link>
  );
}
