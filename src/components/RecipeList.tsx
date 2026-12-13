"use client";
// 仕様: docs/specs/screens.md#一覧
// 一覧の画面。検索、絞り込み、並び替えは、書き出したレシピをもとに画面の中で行う。
import { useState } from "react";
import { loadViewCounts } from "@/data/views";
import { recipeBadge } from "@/domain/badges";
import { CATEGORIES, categoryColor, type Category } from "@/domain/categories";
import {
  selectRecipes,
  SORT_ORDERS,
  type ListItem,
  type SortOrder,
  type ViewCounts,
  viewCountOf,
} from "@/domain/list";
import { SearchIcon, StarIcon } from "./icons";
import { RecipeCard } from "./RecipeCard";
import { BORDER, HEADING } from "./styles";
import { ToggleChip } from "./ToggleChip";
import { useOpenedAt } from "./useOpenedAt";

/** よく見る順の閲覧数の読み込み。選ぶまでは読まない */
type ViewCountsState =
  { status: "idle" | "loading" | "failed" } | { status: "loaded"; counts: ViewCounts };

/** 一覧の上の札（お気に入り、カテゴリ）の形 */
const CHIP_SHAPE = "h-10.5 rounded-[21px]";
const CATEGORY_CHIP_SHAPE = `${CHIP_SHAPE} px-4`;

export function RecipeList({ items }: { items: readonly ListItem[] }) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState<Category | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<SortOrder>("new");
  const [viewCounts, setViewCounts] = useState<ViewCountsState>({ status: "idle" });
  const openedAt = useOpenedAt();

  const counts = viewCounts.status === "loaded" ? viewCounts.counts : undefined;
  const showViews = sort === "views" && counts !== undefined;
  const shown = selectRecipes(items, { text, category, favoritesOnly, sort }, counts);

  function changeSort(next: SortOrder) {
    setSort(next);
    if (next !== "views" || viewCounts.status === "loaded" || viewCounts.status === "loading") {
      return;
    }
    setViewCounts({ status: "loading" });
    loadViewCounts().then(
      (loaded) => setViewCounts({ status: "loaded", counts: loaded }),
      () => setViewCounts({ status: "failed" }),
    );
  }

  return (
    <>
      <header className="flex h-15 items-center px-5">
        <h1 className={`m-0 text-[21px] ${HEADING}`}>レシピをさがす</h1>
      </header>
      <div className="flex flex-col gap-3.5 px-4">
        <label
          className={`flex h-12.5 items-center gap-2.5 rounded-[18px] bg-white px-4 shadow-pop-3 ${BORDER}`}
        >
          <SearchIcon />
          <span className="sr-only">料理名か食材で探す</span>
          <input
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="料理名・食材で探す"
            className="min-w-0 flex-1 border-0 bg-transparent text-ink outline-none"
          />
        </label>
        <div
          role="group"
          aria-label="カテゴリー"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pt-0.5 pb-1.5 [scrollbar-width:none]"
        >
          <ToggleChip
            pressed={category === null}
            pressedColor="var(--color-mustard)"
            onClick={() => setCategory(null)}
            shape={CATEGORY_CHIP_SHAPE}
          >
            すべて
          </ToggleChip>
          {CATEGORIES.map(({ id, label }) => (
            <ToggleChip
              key={id}
              pressed={category === id}
              pressedColor={categoryColor(id)}
              onClick={() => setCategory(id)}
              shape={CATEGORY_CHIP_SHAPE}
            >
              {label}
            </ToggleChip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleChip
            pressed={favoritesOnly}
            pressedColor="var(--color-cream)"
            onClick={() => setFavoritesOnly(!favoritesOnly)}
            shape={`${CHIP_SHAPE} px-3.5`}
            restShadow="shadow-pop-2"
          >
            <StarIcon filled={favoritesOnly} />
            お気に入り
          </ToggleChip>
          <label className="ml-auto flex items-center">
            <span className="sr-only">並び順</span>
            <select
              value={sort}
              onChange={(event) => changeSort(event.target.value as SortOrder)}
              className={`h-10.5 rounded-[14px] bg-white px-2.5 text-sm font-bold text-ink ${BORDER}`}
            >
              {SORT_ORDERS.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="m-0 text-[13px] text-muted" aria-live="polite">
          {shown.length}品
          {sort === "views" && viewCounts.status === "failed" && "・閲覧数を読めませんでした"}
          {showViews && "・開いた回数の多い順（全端末の合計）"}
        </p>
      </div>
      <main className="grid grid-cols-2 gap-x-3.5 gap-y-4 px-4 pt-2.5 pb-10">
        {shown.map((item, index) => (
          <RecipeCard
            key={item.id}
            item={item}
            badge={openedAt && recipeBadge(item, openedAt)}
            tilt={index % 2 === 0 ? "left" : "right"}
            viewCount={showViews ? viewCountOf(counts, item.id) : null}
          />
        ))}
        {shown.length === 0 && (
          <p className="col-span-full my-6 text-center text-muted">合う料理がありません</p>
        )}
      </main>
    </>
  );
}
