"use client";
// 仕様: docs/specs/screens.md#一覧
// 一覧の画面。検索、絞り込み、並び替えは、書き出したレシピをもとに画面の中で行う。
import { useState } from "react";
import { loadViewCounts } from "@/data/views";
import { recipeBadge } from "@/domain/badges";
import { CATEGORIES, categoryColor, type Category } from "@/domain/categories";
import {
  foodSuggestions,
  selectRecipes,
  SORT_ORDERS,
  type ListItem,
  type SortOrder,
  type ViewCounts,
  viewCountOf,
} from "@/domain/list";
import { tagGroups } from "@/domain/tags";
import { CloseIcon, FilterIcon, SearchIcon, StarIcon } from "./icons";
import { RecipeCard } from "./RecipeCard";
import { BORDER, HEADING, PRESSABLE } from "./styles";
import { TagSheet } from "./TagSheet";
import { chipClass, ToggleChip } from "./ToggleChip";
import { clearListEntry, useListEntry } from "./useListEntry";
import { useOpenedAt } from "./useOpenedAt";

/** よく見る順の閲覧数の読み込み。選ぶまでは読まない */
type ViewCountsState =
  | { status: "idle" | "loading" | "failed" }
  | { status: "loaded"; counts: ViewCounts };

/** 一覧の上の札（お気に入り、カテゴリ）の形 */
const CHIP_SHAPE = "h-10.5 rounded-[21px]";
const CATEGORY_CHIP_SHAPE = `${CHIP_SHAPE} px-4`;
/** 食材の候補の札の形 */
const FOOD_CHIP_SHAPE = "h-9.5 rounded-[19px] px-3.5";
/** 横に流れる札の並び */
const RAIL = "-mx-4 flex gap-2 overflow-x-auto px-4 pt-0.5 pb-1.5 [scrollbar-width:none]";

/** 画面で変える絞り込み。書かなかったほうは今のまま */
type FilterChange = { category?: Category | null; tags?: readonly string[] };

export function RecipeList({ items }: { items: readonly ListItem[] }) {
  const [text, setText] = useState("");
  // カテゴリーとタグは、画面で変えるまでは undefined で、住所の最初の絞り込みを使う
  const [chosenCategory, setChosenCategory] = useState<Category | null>();
  const [chosenTags, setChosenTags] = useState<readonly string[]>();
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<SortOrder>("new");
  const [viewCounts, setViewCounts] = useState<ViewCountsState>({ status: "idle" });
  const [sheetOpen, setSheetOpen] = useState(false);
  const openedAt = useOpenedAt();
  const { search, entry } = useListEntry();
  // 住所の最初の絞り込みが変わったら（詳細のタグから開き直したなど）、画面で変えた絞り込みを捨てて住所に従う
  const [appliedSearch, setAppliedSearch] = useState<string | null>(null);
  if (search !== null && search !== appliedSearch) {
    setAppliedSearch(search);
    setChosenCategory(undefined);
    setChosenTags(undefined);
  }

  const groups = tagGroups(items);
  const knownTags = new Set(groups.flatMap((group) => group.names));
  const category = chosenCategory === undefined ? (entry?.category ?? null) : chosenCategory;
  // どのレシピにもないタグは、住所にあっても選んだことにしない
  const tags = (chosenTags ?? entry?.tags ?? []).filter((tag) => knownTags.has(tag));
  const counts = viewCounts.status === "loaded" ? viewCounts.counts : undefined;
  const showViews = sort === "views" && counts !== undefined;
  const shown = selectRecipes(items, { text, category, favoritesOnly, tags, sort }, counts);
  const typed = text.trim();
  const foods = foodSuggestions(items, typed);

  /** 画面で絞り込みを変えたら、住所の最初の絞り込みから引き継いで、住所からは消す */
  function changeFilter(change: FilterChange) {
    setChosenCategory("category" in change ? change.category : category);
    setChosenTags(change.tags ?? tags);
    setAppliedSearch(clearListEntry());
  }

  function toggleTag(name: string) {
    changeFilter({
      tags: tags.includes(name) ? tags.filter((tag) => tag !== name) : [...tags, name],
    });
  }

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
        {foods.length > 0 && (
          <div className="flex flex-col gap-1">
            <span className="text-[13px] font-bold text-muted" aria-hidden="true">
              {typed ? `「${typed}」を含む食材` : "よく使う食材から"}
            </span>
            <div role="group" aria-label="食材の候補" className={RAIL}>
              {foods.map(({ name, count }) => (
                <ToggleChip
                  key={name}
                  pressed={typed === name}
                  pressedColor="var(--color-mustard)"
                  onClick={() => setText(typed === name ? "" : name)}
                  shape={FOOD_CHIP_SHAPE}
                  restShadow="shadow-pop-2"
                >
                  {name}
                  <span className="font-medium text-muted">
                    {count}
                    <span className="sr-only">品</span>
                  </span>
                </ToggleChip>
              ))}
            </div>
          </div>
        )}
        <div role="group" aria-label="カテゴリー" className={RAIL}>
          <ToggleChip
            pressed={category === null}
            pressedColor="var(--color-mustard)"
            onClick={() => changeFilter({ category: null })}
            shape={CATEGORY_CHIP_SHAPE}
          >
            すべて
          </ToggleChip>
          {CATEGORIES.map(({ id, label }) => (
            <ToggleChip
              key={id}
              pressed={category === id}
              pressedColor={categoryColor(id)}
              onClick={() => changeFilter({ category: id })}
              shape={CATEGORY_CHIP_SHAPE}
            >
              {label}
            </ToggleChip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {groups.length > 0 && (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={sheetOpen}
              onClick={() => setSheetOpen(true)}
              className={chipClass(tags.length > 0, `${CHIP_SHAPE} px-3.5`, "shadow-pop-2")}
              style={tags.length > 0 ? { backgroundColor: "var(--color-cream)" } : undefined}
            >
              <FilterIcon />
              タグ
              {tags.length > 0 && (
                <>
                  {` ${tags.length}`}
                  <span className="sr-only">つ選択中</span>
                </>
              )}
            </button>
          )}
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
        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {tags.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => toggleTag(name)}
                aria-label={`${name}を外す`}
                className={`flex h-8 items-center gap-1 rounded-2xl bg-cream pr-2.5 pl-3 text-[13px] font-bold text-ink ${BORDER} ${PRESSABLE}`}
              >
                {name}
                <CloseIcon />
              </button>
            ))}
            <button
              type="button"
              onClick={() => changeFilter({ tags: [] })}
              className="h-8 px-1.5 text-[13px] font-bold text-muted underline"
            >
              タグを外す
            </button>
          </div>
        )}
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
      <TagSheet
        open={sheetOpen}
        groups={groups}
        picked={tags}
        matchCount={shown.length}
        onToggle={toggleTag}
        onClear={() => changeFilter({ tags: [] })}
        onClose={() => setSheetOpen(false)}
      />
    </>
  );
}
