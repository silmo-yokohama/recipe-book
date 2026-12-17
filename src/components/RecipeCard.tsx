// 仕様: docs/specs/screens.md#一覧
// 仕様: docs/specs/screens.md#トップ
import Link from "next/link";
import type { Badge } from "@/domain/badges";
import { categoryInfo } from "@/domain/categories";
import { cardTags, type ListItem } from "@/domain/list";
import { recipeDetailPath } from "@/domain/paths";
import { DishCover } from "./DishCover";
import { StarIcon } from "./icons";
import { BORDER, HEADING, PRESSABLE } from "./styles";

const BADGES: Record<Badge, { label: string; className: string }> = {
  new: { label: "NEW!", className: "bg-tomato" },
  updated: { label: "更新", className: "bg-blueberry" },
};

/** 一覧とトップのカード */
export function RecipeCard({
  item,
  badge,
  tilt,
  viewCount,
  note,
}: {
  item: ListItem;
  badge: Badge | null;
  /** 印の傾き。となりのカードと向きを変える */
  tilt: "left" | "right";
  /** よく見る順のときだけ出す閲覧数 */
  viewCount: number | null;
  /** タグの代わりに出す一言（トップの「12月11日に登録」など）。なければタグを出す */
  note?: string;
}) {
  return (
    <Link
      href={recipeDetailPath(item.id)}
      className={`relative flex flex-col rounded-[20px] bg-white shadow-pop-3 ${BORDER} ${PRESSABLE}`}
    >
      <DishCover
        category={item.category}
        photoUrl={item.photoUrl}
        title={item.title}
        variant="card"
      />
      {badge && (
        <span
          className={`absolute -top-2.5 -left-1.5 rounded-xl px-2.5 py-0.5 text-[13px] text-white ${HEADING} ${BORDER} ${tilt === "left" ? "-rotate-8" : "rotate-6"} ${BADGES[badge].className}`}
        >
          {BADGES[badge].label}
        </span>
      )}
      {item.isFavorite && (
        <span
          className={`absolute top-2 right-2 flex size-7.5 items-center justify-center rounded-full bg-white ${BORDER}`}
        >
          <StarIcon />
          <span className="sr-only">お気に入り</span>
        </span>
      )}
      <div className="flex flex-col gap-1 px-3 pt-2.5 pb-3">
        <span className="text-xs font-bold text-muted">{categoryInfo(item.category).label}</span>
        <span className="text-sm leading-[1.45] font-bold">{item.title}</span>
        {note === undefined ? (
          <div className="mt-0.5 flex flex-wrap gap-1">
            {cardTags(item.tags).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-oat px-2 py-[5px] text-[11px] leading-none"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs text-muted">{note}</span>
        )}
        {viewCount !== null && (
          <span className="text-xs font-bold text-blueberry">{viewCount}回見た</span>
        )}
      </div>
    </Link>
  );
}
