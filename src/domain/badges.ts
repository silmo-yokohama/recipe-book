// 仕様: docs/specs/screens.md#一覧
import type { Recipe } from "./recipe";

/** 登録や更新から、この日数のあいだ印を出す */
export const BADGE_DAYS = 14;

const DAY_MS = 24 * 60 * 60 * 1000;

export type Badge = "new" | "updated";

/**
 * カードに出す印。登録から 14 日以内は NEW、中身を変えてから 14 日以内は更新。両方なら NEW。
 * 画面を開いた時刻で決めるので、now は画面の中で渡す
 */
export function recipeBadge(
  recipe: Pick<Recipe, "createdAt" | "updatedAt">,
  now: Date,
): Badge | null {
  const created = Date.parse(recipe.createdAt);
  const updated = Date.parse(recipe.updatedAt);
  const isRecent = (time: number) => now.getTime() - time < BADGE_DAYS * DAY_MS;

  if (isRecent(created)) return "new";
  if (updated > created && isRecent(updated)) return "updated";
  return null;
}
