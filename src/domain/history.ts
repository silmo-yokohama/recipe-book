// 仕様: docs/specs/screens.md#レシピ
// 変更履歴の並び。調整や感想の記録を新しい順に並べ、いちばん下に登録した日を置く。
import type { Recipe } from "./recipe";

/** 日付を決める時間帯。データベースの日付（recipe_changes.changed_on）と同じく日本時間 */
const TIME_ZONE = "Asia/Tokyo";

const FULL_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 「2026-12-08」を「2026.12.8」の形にする */
export function formatDotDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new Error(`日付の形が違う: ${date}`);
  return `${match[1]}.${Number(match[2])}.${Number(match[3])}`;
}

/** 日時（ISO 8601）の、日本時間での日付（YYYY-MM-DD） */
export function tokyoDate(isoDateTime: string): string {
  return FULL_DATE.format(new Date(isoDateTime));
}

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
