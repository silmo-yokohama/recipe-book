// 仕様: docs/specs/screens.md#一覧
// サイトを開いた時刻。NEW と更新の印を決めるのに使う。
// タブでサイトを読み込んだときに 1 度だけ決め、一覧と詳細を行き来しても変わらない。
// タブを何日も開いたままにすると古い時刻のままになるが、読み直せば決め直すので、それでよいとしている。
import { useSyncExternalStore } from "react";

let openedAt: Date | undefined;

function subscribe(): () => void {
  // 開いた時刻は変わらないので、知らせることはない
  return () => {};
}

function getSnapshot(): Date {
  openedAt ??= new Date();
  return openedAt;
}

function getServerSnapshot(): null {
  // ページは組み立てのときに書き出すので、組み立てた時刻ではなく開いた時刻で決めるため、端末に来るまで決めない
  return null;
}

/** 端末でサイトを開いた時刻。組み立てのとき（サーバー）は null */
export function useOpenedAt(): Date | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
