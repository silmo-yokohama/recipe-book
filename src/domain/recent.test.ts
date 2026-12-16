// 仕様: docs/specs/screens.md#トップ
import { describe, expect, it } from "vitest";
import { addRecent, parseRecent, pickRecent, RECENT_KEEP } from "./recent";

describe("addRecent", () => {
  it("見た料理を先頭に足し、前の位置からは消す", () => {
    expect(addRecent(["a", "b", "c"], "b")).toEqual(["b", "a", "c"]);
    expect(addRecent([], "a")).toEqual(["a"]);
  });

  it("残す数を超えたら古いものから落とす", () => {
    const ids = Array.from({ length: RECENT_KEEP }, (_, index) => `r${index}`);
    const added = addRecent(ids, "new");
    expect(added.length).toBe(RECENT_KEEP);
    expect(added[0]).toBe("new");
    expect(added.includes(`r${RECENT_KEEP - 1}`)).toBe(false);
  });
});

describe("parseRecent", () => {
  it("ID の並びを読む", () => {
    expect(parseRecent('["a","b"]')).toEqual(["a", "b"]);
  });

  it("なければ、読めなければ、形が違えば空にする。文字でないものは落とす", () => {
    expect(parseRecent(null)).toEqual([]);
    expect(parseRecent("{")).toEqual([]);
    expect(parseRecent('{"a":1}')).toEqual([]);
    expect(parseRecent('["a",1,null]')).toEqual(["a"]);
  });
});

describe("pickRecent", () => {
  it("並びの順に、今あるレシピだけを決まった数まで拾う", () => {
    const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
    expect(pickRecent(["c", "gone", "a", "b"], items, 2)).toEqual([{ id: "c" }, { id: "a" }]);
  });
});
