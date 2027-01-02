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

export function CopyIcon(props: IconProps) {
  return <LineIcon {...props} d="M9 9h11v11H9zM5 15H4V4h11v1" />;
}

export function ShuffleIcon(props: IconProps) {
  return (
    <LineIcon {...props} d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3" />
  );
}

/** サイトの印を描く箱。下の 2 つのパスは、この箱の中の座標で書く */
export const LOGO_VIEW_BOX = "0 0 44 44";
/** サイトの印のおわんの形。ホーム画面のアイコンとタブの絵も同じ形で描く */
export const LOGO_BOWL_PATH = "M6 20h32a16 14 0 0 1-32 0z";
/** おわんの下の台（高台） */
export const LOGO_FOOT_PATH = "M18 34h8v4h-8z";

/** サイトの印のおわん。濃い地に置くときは、線の色を stroke-paper に変える */
export function LogoIcon({
  size = 30,
  strokeClassName = "stroke-ink",
}: {
  size?: number;
  strokeClassName?: "stroke-ink" | "stroke-paper";
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={LOGO_VIEW_BOX}
      strokeWidth={2.5}
      strokeLinejoin="round"
      aria-hidden="true"
      className={`fill-mustard ${strokeClassName}`}
    >
      <path d={LOGO_BOWL_PATH} />
      <path d={LOGO_FOOT_PATH} />
    </svg>
  );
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

/** 鍋のキャラクター。顔だけを変えて使う。strokeWidth は 120 四方の絵の中の太さ */
function PotIcon({
  size,
  strokeWidth = 5,
  children,
}: {
  size: number;
  strokeWidth?: number;
  children: React.ReactNode;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
      className="shrink-0 stroke-ink"
      strokeWidth={strokeWidth}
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

/** 湯気の立つ鍋。トップの上に大きく出す。湯気は動きを減らす設定の端末では動かさない */
export function SteamingPotIcon({ size = 118 }: { size?: number }) {
  const steam = "fill-none motion-safe:animate-steam [transform-box:fill-box] origin-bottom";
  return (
    <PotIcon size={size} strokeWidth={3}>
      <path d="M48 30c-6-8 6-12 0-20" className={steam} />
      <path d="M62 28c-6-8 6-12 0-20" className={`${steam} [animation-delay:0.8s]`} />
      <path d="M76 30c-6-8 6-12 0-20" className={`${steam} [animation-delay:1.6s]`} />
      <circle cx="48" cy="66" r="3.5" className="fill-ink" stroke="none" />
      <circle cx="72" cy="66" r="3.5" className="fill-ink" stroke="none" />
      <path d="M54 76q6 6 12 0" fill="none" />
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
