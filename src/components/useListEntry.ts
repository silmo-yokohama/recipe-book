// 仕様: docs/specs/screens.md#一覧
// 一覧の住所に付いた最初の絞り込み（?category= と ?tag=）を読む。
// 一覧のページは組み立てのときに書き出すので、住所の ? 以降は端末に来てから読む。
import { useMemo, useSyncExternalStore } from "react";
import { parseListEntry, type ListEntry } from "@/domain/paths";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

function getSnapshot(): string {
  return window.location.search;
}

function getServerSnapshot(): null {
  return null;
}

/**
 * 住所の ? 以降（search）と、そこから読んだ最初の絞り込み（entry）。
 * 組み立てのとき（サーバー）はどちらも null
 */
export function useListEntry(): { search: string | null; entry: ListEntry | null } {
  const search = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const entry = useMemo(() => (search === null ? null : parseListEntry(search)), [search]);
  return { search, entry };
}

/**
 * 画面で絞り込みを変えたら、住所の最初の絞り込みを消す。読み直したときに古い絞り込みが戻らないように。
 * 消したあとの住所の ? 以降（空）を返す
 */
export function clearListEntry(): string {
  if (window.location.search !== "") {
    window.history.replaceState(window.history.state, "", window.location.pathname);
  }
  return "";
}
