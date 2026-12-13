// 仕様: docs/specs/screens.md#料理の詳細
import { categoryColor, type Category } from "@/domain/categories";
import { CategoryIcon } from "./icons";
import { BORDER } from "./styles";

const VARIANTS = {
  /** 一覧のカードの上半分 */
  card: { className: "h-26 rounded-t-[18px] border-b-2 border-ink", iconSize: 52 },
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
