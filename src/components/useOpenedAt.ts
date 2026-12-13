// 仕様: docs/specs/screens.md#一覧
// 画面を開いた時刻。NEW と更新の印を決めるのに使う。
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

/** 端末で画面を開いた時刻。組み立てのとき（サーバー）は null */
export function useOpenedAt(): Date | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
