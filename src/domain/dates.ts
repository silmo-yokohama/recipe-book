// 仕様: docs/specs/screens.md#料理の詳細
// 画面に出す日付。サーバーと端末で日付がずれないよう、日本時間で決める。
import { wasEdited } from "./badges";
import type { Recipe } from "./recipe";

/** 日付を決める時間帯。日本で使うので、データベースの日付と同じく日本時間にそろえる */
const TIME_ZONE = "Asia/Tokyo";

const MONTH_DAY = new Intl.DateTimeFormat("ja-JP", {
  timeZone: TIME_ZONE,
  month: "numeric",
  day: "numeric",
});

/** 日時（ISO 8601）を「12/8」の形にする */
export function formatMonthDay(isoDateTime: string): string {
  return MONTH_DAY.format(new Date(isoDateTime));
}

/** 料理の詳細に出す日付。中身を変えていれば「12/8 更新」、登録したままなら「12/8 登録」 */
export function recipeDateLine(recipe: Pick<Recipe, "createdAt" | "updatedAt">): string {
  return wasEdited(recipe)
    ? `${formatMonthDay(recipe.updatedAt)} 更新`
    : `${formatMonthDay(recipe.createdAt)} 登録`;
}
