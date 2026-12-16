// 仕様: docs/specs/screens.md#トップ
// トップに並べるもの。カテゴリーの数、気分のタグ、新しく入った・変わった料理、更新履歴、おまかせの 1 品。
import { recipeBadge, type Badge } from "./badges";
import { CATEGORIES, type Category } from "./categories";
import {
  formatJapaneseDate,
  formatJapaneseMonthDay,
  formatShortDate,
  tokyoDate,
  tokyoHour,
} from "./dates";
import type { ListItem } from "./list";
import type { Recipe } from "./recipe";
import { tagGroups } from "./tags";

/** 「新しく入った・変わった」に出す数 */
export const FRESH_COUNT = 4;

/** 更新履歴に出す数 */
export const LOG_COUNT = 4;

/** 「最近見たレシピ」に出す数 */
export const RECENT_COUNT = 8;

/** 開いた時刻（日本時間）に合わせたあいさつ */
export function greeting(now: Date): string {
  const hour = tokyoHour(now);
  if (hour >= 4 && hour < 11) return "おはようございます";
  if (hour >= 11 && hour < 18) return "こんにちは";
  return "こんばんは";
}

/** カテゴリーごとの料理の数。料理のないカテゴリーは 0 */
export function categoryCounts(items: readonly { category: Category }[]): Record<Category, number> {
  const counts = Object.fromEntries(CATEGORIES.map(({ id }) => [id, 0])) as Record<
    Category,
    number
  >;
  for (const item of items) counts[item.category] += 1;
  return counts;
}

/** 「気分で探す」に並べるタグ。どれかの料理に付いている気分のタグを、タグの表の順に */
export function moodTags(items: readonly ListItem[]): string[] {
  return tagGroups(items).find((group) => group.kind === "mood")?.names ?? [];
}

/** 「新しく入った・変わった」の 1 品 */
export type FreshItem = {
  item: ListItem;
  badge: Badge;
  /** 「12月11日に登録」「12月8日に更新」 */
  when: string;
};

/**
 * NEW か更新の印が付く料理を、登録か調整の新しい順に決まった数まで。
 * 印は一覧と同じく、端末でサイトを開いた時刻で決める
 */
export function freshItems(items: readonly ListItem[], now: Date): FreshItem[] {
  return items
    .flatMap((item) => {
      const badge = recipeBadge(item, now);
      if (!badge) return [];
      const at = badge === "new" ? item.createdAt : item.updatedAt;
      const when = `${formatJapaneseMonthDay(at)}に${badge === "new" ? "登録" : "更新"}`;
      return [{ item, badge, at, when }];
    })
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.item.id.localeCompare(b.item.id))
    .slice(0, FRESH_COUNT)
    .map(({ item, badge, when }) => ({ item, badge, when }));
}

/** 更新履歴の 1 行 */
export type LogEntry = {
  recipeId: string;
  title: string;
  kind: "created" | "adjusted";
  /** 「12/11」 */
  date: string;
  /** 登録なら料理の概要、調整ならどこをどう調整したか。なければ null */
  note: string | null;
};

type DatedEntry = LogEntry & { sortDate: string; createdAt: string; order: number };

/** 同じ日の中での上下。調整を登録より上にする */
const KIND_RANK: Record<LogEntry["kind"], number> = { adjusted: 0, created: 1 };

/**
 * 料理の登録と、作り方の調整を、新しい順に決まった数まで並べる。感想だけの記録は出さない。
 * 同じ日なら調整を登録より上にし（登録したあとに調整するため）、そのあとは料理の新しい順。
 * 同じ料理の同じ日の調整は、記録の新しい順
 */
export function updateLog(
  recipes: readonly Pick<Recipe, "id" | "title" | "summary" | "createdAt" | "changes">[],
): LogEntry[] {
  const entries: DatedEntry[] = recipes.flatMap((recipe) => {
    const base = { recipeId: recipe.id, title: recipe.title, createdAt: recipe.createdAt };
    const created = tokyoDate(recipe.createdAt);
    const adjusted = recipe.changes.flatMap((change, index) =>
      change.adjustments === null
        ? []
        : [
            {
              ...base,
              kind: "adjusted" as const,
              sortDate: change.date,
              date: formatShortDate(change.date),
              note: change.adjustments,
              // 料理の中の記録は新しい順に並んでいる。同じ料理どうしでだけ比べる
              order: -index,
            },
          ],
    );
    return [
      ...adjusted,
      {
        ...base,
        kind: "created" as const,
        sortDate: created,
        date: formatShortDate(created),
        note: recipe.summary,
        order: 0,
      },
    ];
  });
  return entries
    .sort(
      (a, b) =>
        b.sortDate.localeCompare(a.sortDate) ||
        KIND_RANK[a.kind] - KIND_RANK[b.kind] ||
        Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
        (a.recipeId === b.recipeId ? b.order - a.order : 0) ||
        a.recipeId.localeCompare(b.recipeId),
    )
    .slice(0, LOG_COUNT)
    .map(({ recipeId, title, kind, date, note }) => ({ recipeId, title, kind, date, note }));
}

/** いちばん最近に料理を登録したか中身を変えた日（「2026年12月11日」）。料理がなければ null */
export function lastUpdated(recipes: readonly Pick<Recipe, "updatedAt">[]): string | null {
  // 登録したときは updatedAt が createdAt と同じなので、updatedAt だけを見ればよい
  const latest = recipes
    .map((recipe) => recipe.updatedAt)
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
  return latest === undefined ? null : formatJapaneseDate(latest);
}

/**
 * おまかせの 1 品の番号。前に選んだものとは別の料理にする。料理がなければ null。
 * random は 0 以上 1 未満の数を返す関数（Math.random）
 */
export function pickIndex(
  count: number,
  previous: number | null,
  random: () => number,
): number | null {
  if (count === 0) return null;
  if (count === 1) return 0;
  // 前のものを除いた中から選ぶ
  const candidates = previous === null || previous >= count ? count : count - 1;
  const index = Math.floor(random() * candidates);
  return previous !== null && previous < count && index >= previous ? index + 1 : index;
}
