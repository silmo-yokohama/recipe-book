"use client";
// 仕様: docs/specs/screens.md#トップ
// トップの画面。最近見たレシピ、新しく入った・変わった料理、あいさつ、おまかせの 1 品は、
// 端末の記録や開いた時刻で決めるので、画面の中で組み立てる。
import Link from "next/link";
import { CATEGORIES, categoryColor } from "@/domain/categories";
import type { ListItem } from "@/domain/list";
import { LIST_PATH, listPath, recipeDetailPath, TOP_PATH } from "@/domain/paths";
import { pickRecent } from "@/domain/recent";
import { categoryCounts, freshItems, moodTags, RECENT_COUNT, type LogEntry } from "@/domain/top";
import { CategoryCover } from "./CategoryCover";
import { CategoryIcon, LogoIcon, SearchIcon } from "./icons";
import { RecipeCard } from "./RecipeCard";
import { BORDER, HEADING, PRESSABLE } from "./styles";
import { TopHero } from "./TopHero";
import { useOpenedAt } from "./useOpenedAt";
import { useRecentRecipeIds } from "./useRecentRecipes";

/** 見出しの文字 */
const SECTION_HEADING = `m-0 text-xl ${HEADING}`;

/** 「最近見たレシピ」の札の傾き。となりと向きを変える */
const TILE_TILTS = ["-rotate-[1.5deg]", "rotate-1", "-rotate-[0.5deg]"] as const;

/** 更新履歴の種類の札 */
const LOG_KINDS: Record<LogEntry["kind"], { label: string; className: string }> = {
  created: { label: "登録", className: "bg-tomato" },
  adjusted: { label: "調整", className: "bg-blueberry" },
};

export function TopPage({
  items,
  log,
  lastUpdated,
}: {
  items: readonly ListItem[];
  log: readonly LogEntry[];
  /** いちばん最近に登録か更新をした日。料理がなければ null */
  lastUpdated: string | null;
}) {
  return (
    <>
      <header className="flex h-15 items-center justify-between pr-4 pl-5">
        <Link href={TOP_PATH} className="flex items-center gap-2 no-underline">
          <LogoIcon />
          <span className={`text-[21px] tracking-[0.04em] ${HEADING}`}>レシピ帳</span>
        </Link>
        <Link
          href={LIST_PATH}
          aria-label="レシピを探す"
          className={`flex size-11 items-center justify-center rounded-full bg-white text-ink shadow-pop-2 ${BORDER} ${PRESSABLE}`}
        >
          <SearchIcon />
        </Link>
      </header>
      <main className="flex flex-col">
        <TopHero items={items} />
        <RecentRecipes items={items} />
        <FreshRecipes items={items} />
        <Categories items={items} />
        <UpdateLog log={log} />
      </main>
      <footer className="mt-7.5 flex flex-col gap-1 border-t-2 border-ink bg-ink px-5 pt-5.5 pb-7.5 text-[13px] text-paper">
        <span className={`text-base ${HEADING}`}>レシピ帳</span>
        <span>登録と修正は Claude Duet との会話から。</span>
        {lastUpdated && <span className="text-crumb">最終更新 {lastUpdated}</span>}
      </footer>
    </>
  );
}

/** 最近見たレシピ。この端末で詳細を開いた料理を、新しい順に横に並べる。記録がなければ出さない */
function RecentRecipes({ items }: { items: readonly ListItem[] }) {
  const ids = useRecentRecipeIds();
  const recent = ids ? pickRecent(ids, items, RECENT_COUNT) : [];
  if (recent.length === 0) return null;
  return (
    <section className="mt-8.5 flex flex-col gap-3">
      <div className="flex items-baseline justify-between px-5">
        <h2 className={SECTION_HEADING}>最近見たレシピ</h2>
        <span className="text-xs text-muted">この端末の記録</span>
      </div>
      <div className="flex gap-3 overflow-x-auto px-5 pt-1 pb-2.5 [scrollbar-width:none]">
        {recent.map((item, index) => (
          <Link
            key={item.id}
            href={recipeDetailPath(item.id)}
            className={`flex w-33 shrink-0 flex-col gap-2 rounded-[18px] bg-white p-2.5 text-ink no-underline shadow-pop-3 ${TILE_TILTS[index % TILE_TILTS.length]} ${BORDER} ${PRESSABLE}`}
          >
            <CategoryCover category={item.category} variant="tile" />
            <span className="text-[13px] leading-[1.4] font-bold">{item.title}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** 新しく入った・変わった。NEW か更新の印が付く料理を出す。なければ出さない */
function FreshRecipes({ items }: { items: readonly ListItem[] }) {
  const openedAt = useOpenedAt();
  const fresh = openedAt ? freshItems(items, openedAt) : [];
  if (fresh.length === 0) return null;
  return (
    <section className="mt-6.5 flex flex-col gap-3.5 px-5">
      <div className="flex items-baseline justify-between">
        <h2 className={SECTION_HEADING}>新しく入った・変わった</h2>
        <Link href={LIST_PATH} className="py-2 text-sm font-bold">
          すべて見る
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3.5">
        {fresh.map(({ item, badge, when }, index) => (
          <RecipeCard
            key={item.id}
            item={item}
            badge={badge}
            tilt={index % 2 === 0 ? "left" : "right"}
            viewCount={null}
            note={when}
          />
        ))}
      </div>
    </section>
  );
}

/** カテゴリーと気分から、絞り込んだ一覧を開く */
function Categories({ items }: { items: readonly ListItem[] }) {
  const counts = categoryCounts(items);
  const moods = moodTags(items);
  const tile = `flex flex-col items-center gap-0.5 rounded-[20px] px-1 pt-3 pb-2.5 text-ink no-underline shadow-pop-3 ${BORDER}`;
  return (
    <section className="mt-8.5 flex flex-col gap-3.5 px-5">
      <h2 className={SECTION_HEADING}>カテゴリーから</h2>
      <div className="grid grid-cols-3 gap-3">
        {CATEGORIES.map(({ id, label }) => {
          const count = counts[id];
          const body = (
            <>
              <CategoryIcon category={id} size={38} strokeWidth={2.5} />
              <span className="text-[15px] font-bold">{label}</span>
              <span className="text-xs">{count > 0 ? `${count}品` : "まだなし"}</span>
            </>
          );
          // 料理のないカテゴリーは、開いても何も出ないのでリンクにしない
          return count > 0 ? (
            <Link
              key={id}
              href={listPath({ category: id })}
              className={`${tile} ${PRESSABLE}`}
              style={{ backgroundColor: categoryColor(id) }}
            >
              {body}
            </Link>
          ) : (
            <div key={id} className={`${tile} bg-oat`}>
              {body}
            </div>
          );
        })}
      </div>
      {moods.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-2">
          <h3 className="m-0 w-full text-[13px] font-bold">気分で探す</h3>
          {moods.map((mood) => (
            <Link
              key={mood}
              href={listPath({ tags: [mood] })}
              className={`flex h-10 items-center rounded-[20px] bg-white px-3.5 text-sm font-bold text-ink no-underline shadow-pop-2 ${BORDER} ${PRESSABLE}`}
            >
              {mood}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

/** 更新履歴。料理の登録と作り方の調整を新しい順に出す。なければ出さない */
function UpdateLog({ log }: { log: readonly LogEntry[] }) {
  if (log.length === 0) return null;
  return (
    <section className={`mx-4 mt-8.5 flex flex-col gap-1 rounded-3xl bg-white p-5 ${BORDER}`}>
      <h2 className={`mb-2 ${SECTION_HEADING}`}>更新履歴</h2>
      {log.map((entry, index) => (
        <Link
          // 同じ料理を同じ日に何度か調整することもあるので、並びの番号も使う
          key={`${entry.recipeId}-${index}`}
          href={recipeDetailPath(entry.recipeId)}
          className="grid grid-cols-[52px_minmax(0,1fr)] gap-2.5 border-t-2 border-dashed border-crumb py-2.5 text-ink no-underline"
        >
          <span className={`text-[15px] ${HEADING}`}>{entry.date}</span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-lg px-2 py-px text-[11px] font-bold text-white ${LOG_KINDS[entry.kind].className}`}
              >
                {LOG_KINDS[entry.kind].label}
              </span>
              <b className="text-sm">{entry.title}</b>
            </span>
            {entry.note && (
              <span className="line-clamp-2 text-[13px] text-muted">{entry.note}</span>
            )}
          </span>
        </Link>
      ))}
    </section>
  );
}
