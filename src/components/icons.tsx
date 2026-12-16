// 仕様: docs/specs/architecture.md#同じことを-2-か所に書かない
// 画面で使う絵。どれも飾りなので、読み上げには出さない。
import { CATEGORY_ICON_VIEW_BOX, categoryInfo, type Category } from "@/domain/categories";
import type { Tone } from "@/domain/nutrition";

type IconProps = { size?: number; className?: string };

function LineIcon({
  size = 22,
  className,
  d,
  strokeWidth = 2.5,
}: IconProps & { d: string; strokeWidth?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={d} />
    </svg>
  );
}

export function BackIcon(props: IconProps) {
  return <LineIcon {...props} d="M15 5l-7 7 7 7" />;
}

export function ForwardIcon(props: IconProps) {
  return <LineIcon {...props} d="M9 5l7 7-7 7" />;
}

export function CheckIcon(props: IconProps) {
  return <LineIcon {...props} d="M5 12.5l4.5 4.5L19 7.5" />;
}

export function FilterIcon({ size = 16, className }: IconProps) {
  return <LineIcon size={size} className={className} d="M4 6h16M7 12h10M10 18h4" />;
}

export function CloseIcon({ size = 12, className }: IconProps) {
  return <LineIcon size={size} className={className} strokeWidth={3} d="M6 6l12 12M18 6L6 18" />;
}

export function SearchIcon({ size = 20, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  );
}

/** お気に入りの星。filled が false なら輪郭だけ */
export function StarIcon({
  size = 16,
  className,
  filled = true,
}: IconProps & { filled?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinejoin="round"
      aria-hidden="true"
      className={`text-ink ${filled ? "fill-mustard" : "fill-none"} ${className ?? ""}`}
    >
      <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
    </svg>
  );
}

/** カテゴリーの絵 */
export function CategoryIcon({
  category,
  size = 52,
  strokeWidth = 2.2,
}: {
  category: Category;
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={CATEGORY_ICON_VIEW_BOX}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="text-ink"
    >
      <path d={categoryInfo(category).iconPath} />
    </svg>
  );
}

/** 鍋のキャラクター。顔だけを変えて使う */
function PotIcon({ size, children }: { size: number; children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
      className="shrink-0 stroke-ink"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 44h76v30a22 22 0 0 1-22 22H44a22 22 0 0 1-22-22z" className="fill-chili" />
      <path d="M14 44h92" />
      {children}
    </svg>
  );
}

/** 笑った鍋。作り方の終わりに出す */
export function HappyPotIcon({ size = 40 }: { size?: number }) {
  return (
    <PotIcon size={size}>
      <path d="M42 66q6-6 12 0M66 66q6-6 12 0" fill="none" />
      <path d="M50 78q10 10 20 0" fill="none" />
    </PotIcon>
  );
}

/** ほほえむ鍋。栄養の総評を話す */
export function SmilingPotIcon({ size = 44 }: { size?: number }) {
  return (
    <PotIcon size={size}>
      <circle cx="48" cy="66" r="5" className="fill-ink" stroke="none" />
      <circle cx="72" cy="66" r="5" className="fill-ink" stroke="none" />
      <path d="M52 78q8 7 16 0" fill="none" />
    </PotIcon>
  );
}

const TONE_ICON_PATHS: Record<Tone, string> = {
  good: "M5 12l5 5 9-10",
  warn: "M12 7v6M12 17v.5",
  neutral: "M6 12h12",
};

/** 判定の印。よいはチェック、気を付けたいは「!」、どちらでもないは横線 */
export function ToneIcon({ tone, size = 14 }: { tone: Tone; size?: number }) {
  return <LineIcon size={size} strokeWidth={3} d={TONE_ICON_PATHS[tone]} />;
}
