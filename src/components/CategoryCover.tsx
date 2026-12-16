// 仕様: docs/specs/screens.md#料理の詳細
// 仕様: docs/specs/screens.md#トップ
import { categoryColor, type Category } from "@/domain/categories";
import { CategoryIcon } from "./icons";
import { BORDER } from "./styles";

const VARIANTS = {
  /** 一覧のカードの上半分 */
  card: { className: "h-26 rounded-t-[18px] border-b-2 border-ink", iconSize: 52 },
  /** トップの「最近見たレシピ」の札の上半分 */
  tile: { className: "h-18.5 rounded-xl", iconSize: 34 },
  /** トップのおまかせの 1 品の、小さな四角 */
  thumb: { className: `size-13 shrink-0 rounded-xl ${BORDER}`, iconSize: 30 },
  /** 料理の詳細の、写真の代わり */
  hero: { className: `aspect-4/3 w-full rounded-[26px] shadow-pop-5 ${BORDER}`, iconSize: 96 },
} as const;

/** 写真がないときの表紙。カテゴリーの色と絵を出す */
export function CategoryCover({
  category,
  variant,
}: {
  category: Category;
  variant: keyof typeof VARIANTS;
}) {
  const { className, iconSize } = VARIANTS[variant];
  return (
    <div
      className={`flex items-center justify-center ${className}`}
      style={{ backgroundColor: categoryColor(category) }}
    >
      <CategoryIcon category={category} size={iconSize} />
    </div>
  );
}
