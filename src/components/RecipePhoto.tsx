// 仕様: docs/specs/screens.md#料理の詳細
import Image from "next/image";
import { BORDER } from "./styles";

/**
 * 料理の詳細の写真。AI が描いたものなので、そうと分かる札を重ねる。
 * 写真は Storage に 1K の JPEG で置いてあるので、Vercel の画像の変換は通さない
 */
export function RecipePhoto({ url, title }: { url: string; title: string }) {
  return (
    <figure className={`relative m-0 overflow-hidden rounded-[26px] shadow-pop-5 ${BORDER}`}>
      <Image
        src={url}
        alt={`${title}のイメージ`}
        width={1200}
        height={900}
        unoptimized
        preload
        className="block aspect-4/3 h-auto w-full object-cover"
      />
      <figcaption className="absolute right-3 bottom-3 rounded-lg bg-white/85 px-2 py-0.5 text-[11px] font-bold text-ink">
        AI が生成したイメージ
      </figcaption>
    </figure>
  );
}
