// 仕様: docs/specs/screens.md#ホーム画面に置いたとき
// 仕様: docs/specs/screens.md#ページの題とタブの絵

/**
 * globals.css の文から、色の値を取り出す。CSS の変数を読めない画像の中で、画面と同じ色を使うため。
 * 読めるのは 6 桁の 16 進で書いた色だけ。見つからなければ、違う色の画像を出さないように止める
 */
export function themeColor(css: string, name: string): string {
  const value = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})\\s*;`, "i"))?.[1];
  if (!value) throw new Error(`globals.css に、6 桁の 16 進で書いた色 ${name} がない`);
  return value;
}
