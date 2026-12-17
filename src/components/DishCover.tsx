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
 * label は写真に重ねる札。AI が描いた写真だと分かるようにする（小さな四角は札が入らないので出さない）
 */
const VARIANTS = {
  /** 一覧とトップのカードの上半分。2 列に並ぶ */
  card: {
    className: "h-26 rounded-t-[18px] border-b-2 border-ink",
    iconSize: 52,
    sizes: "(max-width: 448px) calc(50vw - 23px), 201px",
    label: "AI イメージ",
  },
  /** トップの「最近見たレシピ」の札の上半分 */
  tile: {
    className: "h-18.5 rounded-xl",
    iconSize: 34,
    sizes: "112px",
    label: "AI イメージ",
  },
  /** トップのおまかせの 1 品の、小さな四角 */
  thumb: {
    className: `size-13 shrink-0 rounded-xl ${BORDER}`,
    iconSize: 30,
    sizes: "52px",
    label: null,
  },
  /** 料理の詳細の上の大きな写真 */
  hero: {
    className: HERO_FRAME,
    iconSize: 96,
    sizes: "(max-width: 448px) calc(100vw - 32px), 416px",
    label: "AI が生成したイメージ",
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
  const { className, iconSize, sizes, label } = VARIANTS[variant];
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
    <figure className={`relative m-0 overflow-hidden ${className}`}>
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
      {label && (
        // カードでは料理名が読み上げの名前になるよう、札は目で見るだけにする
        <figcaption
          aria-hidden={!isHero}
          className={`absolute rounded-lg bg-white/85 font-bold text-ink ${isHero ? "right-3 bottom-3 px-2 py-0.5 text-[11px]" : "right-1.5 bottom-1.5 px-1.5 text-[10px]"}`}
        >
          {label}
        </figcaption>
      )}
    </figure>
  );
}
