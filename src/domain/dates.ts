// 仕様: docs/specs/screens.md#料理の詳細
// 仕様: docs/specs/screens.md#レシピ
// 仕様: docs/specs/screens.md#トップ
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

const HOUR = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hour: "numeric",
  hourCycle: "h23",
});

/** 時刻の、日本時間での時（0〜23） */
export function tokyoHour(date: Date): number {
  return Number(HOUR.format(date));
}

/** 日時（ISO 8601）を「12/8」の形にする */
export function formatMonthDay(isoDateTime: string): string {
  return formatShortDate(tokyoDate(isoDateTime));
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

/** 日付（YYYY-MM-DD）の年、月、日。形が違えば止める */
function dateParts(date: string): [string, number, number] {
  const match = ISO_DATE.exec(date);
  if (!match) throw new Error(`日付の形が違う: ${date}`);
  return [match[1], Number(match[2]), Number(match[3])];
}

/** 「2026-12-08」を「12/8」の形にする */
export function formatShortDate(date: string): string {
  const [, month, day] = dateParts(date);
  return `${month}/${day}`;
}

/** 日時（ISO 8601）を、日本時間の「12月8日」の形にする */
export function formatJapaneseMonthDay(isoDateTime: string): string {
  const [, month, day] = dateParts(tokyoDate(isoDateTime));
  return `${month}月${day}日`;
}

/** 日時（ISO 8601）を、日本時間の「2026年12月8日」の形にする */
export function formatJapaneseDate(isoDateTime: string): string {
  const [year, month, day] = dateParts(tokyoDate(isoDateTime));
  return `${year}年${month}月${day}日`;
}

/** 「2026-12-08」を「2026.12.8」の形にする */
export function formatDotDate(date: string): string {
  const [year, month, day] = dateParts(date);
  return `${year}.${month}.${day}`;
}

/** 料理の詳細に出す日付。中身を変えていれば「12/8 更新」、登録したままなら「12/8 登録」 */
export function recipeDateLine(recipe: Pick<Recipe, "createdAt" | "updatedAt">): string {
  return wasEdited(recipe)
    ? `${formatMonthDay(recipe.updatedAt)} 更新`
    : `${formatMonthDay(recipe.createdAt)} 登録`;
}
