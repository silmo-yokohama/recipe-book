// 仕様: docs/specs/screens.md#トップ
// 最近見たレシピを、端末（ブラウザの localStorage）に残して読む。
// トップは組み立てのときに書き出すので、記録は端末に来てから読む。
import { useMemo, useSyncExternalStore } from "react";
import { addRecent, parseRecent } from "@/domain/recent";

const STORAGE_KEY = "recipe-book:recent";

/** 同じタブで記録したことを、読んでいる部品に知らせる合図（storage はほかのタブにしか来ない） */
const RECORDED = "recentrecorded";

function read(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // 端末が保存を許していないときは、記録なしとして扱う
    return null;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(RECORDED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(RECORDED, onChange);
  };
}

function getServerSnapshot(): undefined {
  return undefined;
}

/** 見た料理の ID を、見た新しい順に返す。組み立てのとき（サーバー）は null */
export function useRecentRecipeIds(): string[] | null {
  // 残した文字のままを比べ、変わったときだけ読み直す
  const stored = useSyncExternalStore<string | null | undefined>(
    subscribe,
    read,
    getServerSnapshot,
  );
  return useMemo(() => (stored === undefined ? null : parseRecent(stored)), [stored]);
}

/** 料理を見たことを端末に残す。残せなくても料理は読めるので、失敗は気にしない */
export function recordRecentRecipe(id: string): void {
  try {
    const ids = addRecent(parseRecent(read()), id);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    return;
  }
  window.dispatchEvent(new Event(RECORDED));
}
