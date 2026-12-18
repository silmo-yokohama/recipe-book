// 仕様: docs/specs/screens.md#料理の詳細
// 仕様: docs/specs/screens.md#一覧
// 仕様: docs/specs/screens.md#トップ
import Image from "next/image";
import { categoryColor, type Category } from "@/domain/categories";
import { CategoryIcon } from "./icons";
import { BORDER, HERO_FRAME } from "./styles";

/**
 * 出す場所ごとの枠と大きさ。
 * sizes は画面に出る幅。Gemini の画像は 1 枚 800KB ほどと重いので、Vercel の画像の変換でこの幅に縮めて出す。
 */
const VARIANTS = {
  /** 一覧とトップのカードの上半分。2 列に並ぶ */
  card: {
    className: "h-26 rounded-t-[18px] border-b-2 border-ink",
    iconSize: 52,
    sizes: "(max-width: 448px) calc(50vw - 23px), 201px",
  },
  /** トップの「最近見たレシピ」の札の上半分 */
  tile: {
    className: "h-18.5 rounded-xl",
    iconSize: 34,
    sizes: "112px",
  },
  /** トップのおまかせの 1 品の、小さな四角 */
  thumb: {
    className: `size-13 shrink-0 rounded-xl ${BORDER}`,
    iconSize: 30,
    sizes: "52px",
  },
  /** 料理の詳細の「いっしょに作るなら」の、相手の料理の四角 */
  pair: {
    className: `size-17 shrink-0 rounded-[14px] ${BORDER}`,
    iconSize: 36,
    sizes: "68px",
  },
  /** 料理の詳細の上の大きな写真 */
  hero: {
    className: HERO_FRAME,
    iconSize: 96,
    sizes: "(max-width: 448px) calc(100vw - 32px), 416px",
  },
} as const;

/** 料理の表紙。写真があれば写真を、なければカテゴリーの色と絵を出す */
export function DishCover({
  category,
  photoUrl,
  title,
  variant,
}: {
  category: Category;
  photoUrl: string | null;
  title: string;
  variant: keyof typeof VARIANTS;
}) {
  const { className, iconSize, sizes } = VARIANTS[variant];
  if (!photoUrl) {
    return (
      <div
        className={`flex items-center justify-center ${className}`}
        style={{ backgroundColor: categoryColor(category) }}
      >
        <CategoryIcon category={category} size={iconSize} />
      </div>
    );
  }
  const isHero = variant === "hero";
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <Image
        src={photoUrl}
        // カードでは料理名がすぐ横にあるので、読み上げが重ならないよう写真は飾りにする
        alt={isHero ? `${title}のイメージ` : ""}
        fill
        sizes={sizes}
        // 詳細の写真は画面でいちばん大きいので先に読む。カードは見えるところまで来てから読む
        preload={isHero}
        className="object-cover"
      />
    </div>
  );
}
