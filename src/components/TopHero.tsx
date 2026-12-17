"use client";
// 仕様: docs/specs/screens.md#トップ
// トップの上の大きな枠。あいさつ、料理の数、おまかせの 1 品、探すへのリンク。
import Link from "next/link";
import { useState } from "react";
import type { ListItem } from "@/domain/list";
import { LIST_PATH, recipeDetailPath } from "@/domain/paths";
import { greeting, pickIndex } from "@/domain/top";
import { DishCover } from "./DishCover";
import { SearchIcon, ShuffleIcon, SteamingPotIcon } from "./icons";
import { BORDER, HEADING, PRESSABLE } from "./styles";
import { useOpenedAt } from "./useOpenedAt";

export function TopHero({ items }: { items: readonly ListItem[] }) {
  const openedAt = useOpenedAt();
  const [pick, setPick] = useState<number | null>(null);
  const picked = pick === null ? undefined : items[pick];

  return (
    <section
      className={`relative mx-4 mt-1 flex flex-col gap-3.5 rounded-[28px] bg-mustard px-5 pt-6 pb-5.5 shadow-pop-5 ${BORDER}`}
    >
      <div className="absolute top-2 right-2">
        <SteamingPotIcon />
      </div>
      {/* あいさつは開いた時刻で決めるので、端末に来るまでは空けておく */}
      <p className="m-0 min-h-[1.7em] text-[13px] font-bold">{openedAt && greeting(openedAt)}</p>
      <h1 className={`m-0 max-w-[210px] text-[32px] leading-[1.25] ${HEADING}`}>
        今日、
        <br />
        なに作る？
      </h1>
      <p className="m-0 max-w-[220px] text-sm">
        {items.length > 0 ? `${items.length}品のレシピから選べます` : "まだレシピがありません"}
      </p>
      {items.length > 0 && (
        <button
          type="button"
          onClick={() => setPick(pickIndex(items.length, pick, Math.random))}
          className={`flex h-12.5 items-center gap-2 self-start rounded-[25px] bg-tomato px-5 text-base font-bold text-white shadow-pop-3 ${BORDER} ${PRESSABLE}`}
        >
          <ShuffleIcon size={20} />
          おまかせで1品えらぶ
        </button>
      )}
      {/* 選ぶまでは空。空のあいだは並びの隙間を詰める */}
      <div aria-live="polite" className="empty:-mt-3.5">
        {picked && (
          // key で選び直すたびに出る動きをやり直す
          <Link
            key={picked.id}
            href={recipeDetailPath(picked.id)}
            className={`flex -rotate-2 items-center gap-3 rounded-[18px] bg-white p-2.5 text-ink no-underline shadow-pop-3 motion-safe:animate-pop-in ${BORDER} ${PRESSABLE}`}
          >
            <DishCover
              category={picked.category}
              photoUrl={picked.photoUrl}
              title={picked.title}
              variant="thumb"
            />
            <span className="flex min-w-0 flex-col">
              <span className="text-xs font-bold text-muted">今日はこれ！</span>
              <span className="leading-[1.4] font-bold">{picked.title}</span>
            </span>
          </Link>
        )}
      </div>
      <Link
        href={LIST_PATH}
        className={`flex h-12 items-center gap-2.5 rounded-2xl bg-white px-4 text-sm text-muted no-underline ${BORDER} ${PRESSABLE}`}
      >
        <SearchIcon size={18} className="text-ink" />
        料理名・食材で探す
      </Link>
    </section>
  );
}
