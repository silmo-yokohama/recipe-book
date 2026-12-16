// 仕様: docs/specs/screens.md#一覧
// タグの種類と、タグでの絞り込み。種類の並びは、タグを選ぶ画面の並び。

/** タグの種類。label は画面に出す呼び方 */
export const TAG_KINDS = [
  { id: "mood", label: "気分" },
  { id: "taste", label: "味" },
  { id: "method", label: "作り方" },
  { id: "cuisine", label: "ジャンル" },
  { id: "scene", label: "場面" },
] as const;

export type TagKind = (typeof TAG_KINDS)[number]["id"];

export type Tag = {
  kind: TagKind;
  name: string;
  /** タグの表での並び。小さいほど前 */
  sortOrder: number;
};

/** タグの表の順（並びが同じなら名前の順）に並べるときの比べ方 */
export function byTagOrder(a: Tag, b: Tag): number {
  return a.sortOrder - b.sortOrder || a.name.localeCompare(b.name);
}

/** タグを選ぶ画面の 1 段。その種類のタグの名前を、タグの表の順に持つ */
export type TagGroup = { kind: TagKind; label: string; names: string[] };

/** レシピに付いているタグを種類ごとにまとめる。どのレシピにも付いていない種類は出さない */
export function tagGroups(items: readonly { tags: readonly Tag[] }[]): TagGroup[] {
  const byName = new Map<string, Tag>();
  for (const item of items) {
    for (const tag of item.tags) byName.set(tag.name, tag);
  }
  const tags = [...byName.values()].sort(byTagOrder);
  return TAG_KINDS.map(({ id, label }) => ({
    kind: id,
    label,
    names: tags.filter((tag) => tag.kind === id).map((tag) => tag.name),
  })).filter((group) => group.names.length > 0);
}

/** 選んだタグのうち、どのレシピかに付いているものだけを残す。住所から来た知らないタグや重なりを落とす */
export function knownTags(groups: readonly TagGroup[], picked: readonly string[]): string[] {
  const known = new Set(groups.flatMap((group) => group.names));
  return [...new Set(picked)].filter((name) => known.has(name));
}

/**
 * 選んだタグに合うか。同じ種類のタグはどれか 1 つ、ちがう種類のタグはどの種類にも合えばよい。
 * 何も選んでいなければ合う。どのレシピにもないタグは、どの種類にも数えず無視する（knownTags と同じ決まり）
 */
export function matchesTags(
  tags: readonly Tag[],
  picked: readonly string[],
  groups: readonly TagGroup[],
): boolean {
  return groups.every((group) => {
    const wanted = group.names.filter((name) => picked.includes(name));
    return wanted.length === 0 || tags.some((tag) => wanted.includes(tag.name));
  });
}
