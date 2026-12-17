"use client";
// 仕様: docs/specs/screens.md#一覧
// 一覧の住所に付いた最初の絞り込み（形は domain/paths.ts の ListEntry）を読み、画面の絞り込みに渡す。
// Next の useSearchParams で読むので、一覧を開いたまま ? 以降だけが変わるリンク（フッターなど）を押しても読み直す。
import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent } from "react";
import { parseListEntry, type ListEntry } from "@/domain/paths";

/**
 * 住所の最初の絞り込みを読んで onEntry に渡し、住所から消す。画面には何も出さない。
 * 住所を ? のない形にそろえるので、戻るリンクで戻っても同じ一覧（と絞り込み）が出る。
 * 一覧のページは組み立てのときに書き出すので、この部品は Suspense の中に置き、端末に来てから読む
 */
export function ListEntryReader({ onEntry }: { onEntry: (entry: ListEntry) => void }) {
  const search = useSearchParams().toString();
  const apply = useEffectEvent(onEntry);
  useEffect(() => {
    if (search === "") return;
    apply(parseListEntry(search));
    window.history.replaceState(null, "", window.location.pathname);
  }, [search]);
  return null;
}
