// 仕様: docs/specs/screens.md#料理の詳細
// 仕様: docs/specs/screens.md#レシピ
// 画面に出す日付。サーバーと端末で日付がずれないよう、日本時間で決める。
import { wasEdited } from "./badges";
import type { Recipe } from "./recipe";

/** 日付を決める時間帯。日本で使うので、データベースの日付と同じく日本時間にそろえる */
const TIME_ZONE = "Asia/Tokyo";

const FULL_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const MONTH_DAY = new Intl.DateTimeFormat("ja-JP", {
  timeZone: TIME_ZONE,
  month: "numeric",
  day: "numeric",
});

/** 日時（ISO 8601）を「12/8」の形にする */
export function formatMonthDay(isoDateTime: string): string {
  return MONTH_DAY.format(new Date(isoDateTime));
}

/** 日付だけの形（YYYY-MM-DD）。データベースの date の列と同じ */
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** 日付だけの形（YYYY-MM-DD）か */
export function isIsoDate(date: string): boolean {
  return ISO_DATE.test(date);
}

/** 日時（ISO 8601）の、日本時間での日付（YYYY-MM-DD） */
export function tokyoDate(isoDateTime: string): string {
  return FULL_DATE.format(new Date(isoDateTime));
}

/** 「2026-12-08」を「2026.12.8」の形にする */
export function formatDotDate(date: string): string {
  const match = ISO_DATE.exec(date);
  if (!match) throw new Error(`日付の形が違う: ${date}`);
  return `${match[1]}.${Number(match[2])}.${Number(match[3])}`;
}

/** 料理の詳細に出す日付。中身を変えていれば「12/8 更新」、登録したままなら「12/8 登録」 */
export function recipeDateLine(recipe: Pick<Recipe, "createdAt" | "updatedAt">): string {
  return wasEdited(recipe)
    ? `${formatMonthDay(recipe.updatedAt)} 更新`
    : `${formatMonthDay(recipe.createdAt)} 登録`;
}
