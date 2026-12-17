// 仕様: docs/specs/screens.md#料理の詳細
import Image from "next/image";
import { HERO_FRAME } from "./styles";

/**
 * 料理の詳細の写真。AI が描いたものなので、そうと分かる札を重ねる。
 * Gemini の画像は 1 枚 800KB ほどと重いので、Vercel の画像の変換で画面の幅に縮めて出す
 */
export function RecipePhoto({ url, title }: { url: string; title: string }) {
  return (
    <figure className={`relative m-0 overflow-hidden ${HERO_FRAME}`}>
      <Image
        src={url}
        alt={`${title}のイメージ`}
        fill
        sizes="(max-width: 448px) calc(100vw - 32px), 416px"
        preload
        className="object-cover"
      />
      <figcaption className="absolute right-3 bottom-3 rounded-lg bg-white/85 px-2 py-0.5 text-[11px] font-bold text-ink">
        AI が生成したイメージ
      </figcaption>
    </figure>
  );
}
