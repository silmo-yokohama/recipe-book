// 仕様: docs/specs/screens.md#一覧
// 一覧の住所に付いた最初の絞り込み（?category= と ?tag=）を読む。
// 一覧のページは組み立てのときに書き出すので、住所の ? 以降は端末に来てから読む。
import { useMemo, useSyncExternalStore } from "react";
import { parseListEntry, type ListEntry } from "@/domain/paths";

/** 住所の最初の絞り込みを消したことを、読んでいる部品に知らせる合図 */
const CLEARED = "listentrycleared";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  window.addEventListener(CLEARED, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(CLEARED, onChange);
  };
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
 * 住所の最初の絞り込みを、画面の絞り込みに移したあとで住所から消す。
 * 一覧の住所を ? のない形にそろえ、戻るリンクで戻っても同じ一覧（と絞り込み）が出るように
 */
export function clearListEntry(): void {
  if (window.location.search === "") return;
  window.history.replaceState(window.history.state, "", window.location.pathname);
  window.dispatchEvent(new Event(CLEARED));
}
