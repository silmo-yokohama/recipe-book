// 仕様: docs/specs/screens.md#トップ
// 最近見たレシピの記録。料理の ID を、見た新しい順に端末に残す。

/** 端末に残す数。消したレシピの分も入っていることがあるので、トップに出す数より多めに残す */
export const RECENT_KEEP = 20;

/** 見た料理を先頭に足す。前にも見ていれば、前の位置からは消す */
export function addRecent(ids: readonly string[], id: string): string[] {
  return [id, ...ids.filter((other) => other !== id)].slice(0, RECENT_KEEP);
}

/** 端末に残した文字から、料理の ID の並びを読む。読めなければ空にする */
export function parseRecent(stored: string | null): string[] {
  if (stored === null) return [];
  try {
    const value: unknown = JSON.parse(stored);
    if (!Array.isArray(value)) return [];
    return value.filter((id): id is string => typeof id === "string").slice(0, RECENT_KEEP);
  } catch {
    return [];
  }
}

/** ID の並びの順に、今あるレシピだけを、決まった数まで拾う */
export function pickRecent<T extends { id: string }>(
  ids: readonly string[],
  items: readonly T[],
  count: number,
): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.flatMap((id) => byId.get(id) ?? []).slice(0, count);
}
