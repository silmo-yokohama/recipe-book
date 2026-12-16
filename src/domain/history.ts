// 仕様: docs/specs/screens.md#レシピ
// 変更履歴の並び。調整や感想の記録を新しい順に並べ、いちばん下に登録した日を置く。
import { formatDotDate, tokyoDate } from "./dates";
import type { Recipe } from "./recipe";

export type HistoryEntry = {
  /** 「2026.12.8」の形の日付 */
  date: string;
  /** latest はいちばん新しい記録、past はそれより前の記録、created は登録 */
  mark: "latest" | "past" | "created";
  feedback: string | null;
  adjustments: string | null;
};

/** 変更履歴に出す並び。記録を新しい順に並べ、最後に登録した日を足す */
export function historyEntries(recipe: Pick<Recipe, "changes" | "createdAt">): HistoryEntry[] {
  const changes: HistoryEntry[] = recipe.changes.map((change, index) => ({
    date: formatDotDate(change.date),
    mark: index === 0 ? "latest" : "past",
    feedback: change.feedback,
    adjustments: change.adjustments,
  }));
  return [
    ...changes,
    {
      date: formatDotDate(tokyoDate(recipe.createdAt)),
      mark: "created",
      feedback: null,
      adjustments: null,
    },
  ];
}
