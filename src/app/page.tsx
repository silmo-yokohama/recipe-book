import {
  readVerificationImages,
  readVerificationTexts,
} from "@/lib/verification";

// このページはビルドのときに作り切る。リクエストのたびにサーバーで作り直さない。
export const ensureStatic = "navigation";

export default function Home() {
  const texts = readVerificationTexts();
  const images = readVerificationImages();
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "ローカル";

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">recipe-book 確認用の画面</h1>
        <p className="text-sm opacity-70">
          リポジトリに保存したファイルが、ここに出るかを確かめるための仮の画面です。
        </p>
        <p className="text-sm">
          この画面を作ったコミット: <code className="font-mono">{commit}</code>
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">
          文字のファイル（{texts.length} 件）
        </h2>
        {texts.length === 0 && (
          <p className="text-sm opacity-70">まだありません。</p>
        )}
        {texts.map((text) => (
          <article
            key={text.name}
            className="rounded-lg border border-black/15 p-3 dark:border-white/20"
          >
            <h3 className="font-mono text-sm font-bold">{text.name}</h3>
            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-words text-sm">
              {text.content}
            </pre>
          </article>
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">画像（{images.length} 件）</h2>
        {images.length === 0 && (
          <p className="text-sm opacity-70">まだありません。</p>
        )}
        {images.map((image) => (
          <figure
            key={image.name}
            className="rounded-lg border border-black/15 p-3 dark:border-white/20"
          >
            {/* 確認用なので、画像の最適化を通さずにそのまま出す */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image.src}
              alt={image.name}
              className="h-auto w-full rounded"
            />
            <figcaption className="mt-2 font-mono text-sm">
              {image.name}（{Math.round(image.bytes / 1024)} KB）
            </figcaption>
          </figure>
        ))}
      </section>
    </main>
  );
}
