// 仕様: docs/specs/screens.md#全ページ共通のフッター
// どのページにも下に出すフッター。サイトの名前、各ページへの入り口、カテゴリー、クレジットを置く。
import Link from "next/link";
import { CATEGORIES, categoryColor, type Category } from "@/domain/categories";
import { FOOD_COMPOSITION_TABLE, INTAKE_STANDARD } from "@/domain/nutrition-reference";
import { LIST_PATH, listPath, TOP_PATH } from "@/domain/paths";
import { SITE_NAME } from "@/domain/site";
import { LogoIcon } from "./icons";
import { HEADING, PRESSABLE_ON_INK } from "./styles";

/** 上の縁の波。幅 390 の箱に描き、横は画面の幅に合わせて伸ばす */
const WAVE_PATH =
  "M0 16V8Q7.5 0 15 8T30 8T45 8T60 8T75 8T90 8T105 8T120 8T135 8T150 8T165 8T180 8T195 8T210 8T225 8T240 8T255 8T270 8T285 8T300 8T315 8T330 8T345 8T360 8T375 8T390 8V16z";

const PAGE_LINKS = [
  { label: "トップ", href: TOP_PATH },
  { label: "レシピをさがす", href: LIST_PATH },
  { label: "お気に入り", href: listPath({ favoritesOnly: true }) },
] as const;

/** 栄養の数値と 1 食の目安の出どころ */
const CREDITS = [
  `栄養の数値: 文部科学省「${FOOD_COMPOSITION_TABLE}」をもとに AI が概算`,
  `1食の目安: 厚生労働省「${INTAKE_STANDARD}」から計算`,
] as const;

export function SiteFooter({ counts }: { counts: Record<Category, number> }) {
  // 料理のないカテゴリーは、開いても何も出ないので並べない
  const categories = CATEGORIES.filter(({ id }) => counts[id] > 0);
  return (
    <footer className="mt-7.5">
      <svg
        viewBox="0 0 390 16"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="block h-4 w-full fill-ink"
      >
        <path d={WAVE_PATH} />
      </svg>
      <div className="flex flex-col items-center gap-5 bg-ink px-5 pt-5 pb-7 text-center text-paper">
        <Link href={TOP_PATH} className="flex items-center gap-2 text-paper no-underline">
          <LogoIcon size={28} strokeClassName="stroke-paper" />
          <span className={`text-xl tracking-[0.04em] ${HEADING}`}>{SITE_NAME}</span>
        </Link>
        <nav aria-label="ページ" className="flex flex-wrap justify-center gap-2.5">
          {PAGE_LINKS.map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              className={`flex h-11 items-center rounded-[22px] border-2 border-paper bg-mustard px-4 text-sm font-bold text-ink no-underline shadow-pop-paper-2 ${PRESSABLE_ON_INK}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        {categories.length > 0 && (
          <nav
            aria-label="カテゴリー"
            className="grid w-full grid-cols-3 gap-x-2 text-sm font-bold"
          >
            {categories.map(({ id, label }) => (
              <Link
                key={id}
                href={listPath({ category: id })}
                className="flex min-h-10 items-center justify-center gap-1.5 text-paper no-underline"
              >
                <span
                  aria-hidden="true"
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: categoryColor(id) }}
                />
                {label}
              </Link>
            ))}
          </nav>
        )}
        <ul className="m-0 flex w-full list-none flex-col gap-1 border-t border-dashed border-oat-ink p-0 pt-4 text-[11px] leading-[1.6] text-crumb">
          {CREDITS.map((credit) => (
            <li key={credit}>{credit}</li>
          ))}
          <li className="mt-1.5">© 2026 {SITE_NAME}</li>
        </ul>
      </div>
    </footer>
  );
}
