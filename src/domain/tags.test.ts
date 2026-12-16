// 仕様: docs/specs/screens.md#一覧
import { describe, expect, it } from "vitest";
import { byTagOrder, knownTags, matchesTags, TAG_KINDS, tagGroups, type Tag } from "./tags";

const wa: Tag = { kind: "cuisine", name: "和", sortOrder: 10 };
const chuka: Tag = { kind: "cuisine", name: "中華", sortOrder: 12 };
const niru: Tag = { kind: "method", name: "煮る", sortOrder: 21 };
const amakara: Tag = { kind: "taste", name: "甘辛", sortOrder: 30 };
const gattsuri: Tag = { kind: "mood", name: "がっつり", sortOrder: 50 };

describe("TAG_KINDS", () => {
  it("選ぶ画面の並びは 気分、味、作り方、ジャンル、場面", () => {
    expect(TAG_KINDS.map((kind) => kind.label)).toEqual([
      "気分",
      "味",
      "作り方",
      "ジャンル",
      "場面",
    ]);
  });
});

describe("byTagOrder", () => {
  it("タグの表の順。同じなら名前の順", () => {
    const same: Tag = { kind: "cuisine", name: "あ", sortOrder: 10 };
    expect([amakara, wa, same].sort(byTagOrder)).toEqual([same, wa, amakara]);
  });
});

describe("tagGroups", () => {
  it("付いているタグを種類ごとにまとめ、付いていない種類は出さない", () => {
    const groups = tagGroups([{ tags: [niru, wa, gattsuri] }, { tags: [chuka, wa] }]);
    expect(groups).toEqual([
      { kind: "mood", label: "気分", names: ["がっつり"] },
      { kind: "method", label: "作り方", names: ["煮る"] },
      { kind: "cuisine", label: "ジャンル", names: ["和", "中華"] },
    ]);
  });

  it("レシピがなければ空", () => {
    expect(tagGroups([])).toEqual([]);
  });
});

describe("knownTags", () => {
  const groups = tagGroups([{ tags: [wa, niru] }, { tags: [chuka] }]);

  it("どのレシピかに付いているタグだけを、選んだ順に残す", () => {
    expect(knownTags(groups, ["煮る", "おもてなし", "和"])).toEqual(["煮る", "和"]);
  });

  it("重なりは 1 つにする", () => {
    expect(knownTags(groups, ["和", "和"])).toEqual(["和"]);
  });

  it("知らないタグだけなら何も残らない", () => {
    expect(knownTags(groups, ["おもてなし"])).toEqual([]);
  });
});

describe("matchesTags", () => {
  const groups = tagGroups([{ tags: [wa, niru, amakara] }, { tags: [chuka] }]);

  it("何も選んでいなければ合う", () => {
    expect(matchesTags([], [], groups)).toBe(true);
  });

  it("同じ種類はどれか 1 つ、ちがう種類はどれにも合えばよい", () => {
    expect(matchesTags([wa, niru], ["和", "中華"], groups)).toBe(true);
    expect(matchesTags([wa, niru], ["中華", "煮る"], groups)).toBe(false);
    expect(matchesTags([wa, niru], ["和", "煮る", "甘辛"], groups)).toBe(false);
  });

  it("どのレシピにもないタグは無視する", () => {
    expect(matchesTags([wa], ["和", "おもてなし"], groups)).toBe(true);
  });
});
