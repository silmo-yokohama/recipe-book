// 仕様: docs/specs/screens.md#料理のコピー
// 料理のコピーのボタンで写す文。Claude Duet の会話に貼り、どの料理の話かを伝える。

/** 料理名と、開いているページの住所の 2 行。住所は、サイトの住所（origin）にページの住所（path）を付けたもの */
export function dishCopyText({
  title,
  path,
  origin,
}: {
  title: string;
  path: string;
  origin: string;
}): string {
  return `${title}\n${new URL(path, origin).href}`;
}
