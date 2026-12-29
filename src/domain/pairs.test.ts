// 仕様: docs/specs/screens.md#料理の詳細
import { describe, expect, it } from "vitest";
import { pickPairs } from "./pairs";

/** 渡した数を順に返す乱数 */
function sequence(...values: number[]): () => number {
  let index = 0;
  return () => values[index++];
}

describe("pickPairs", () => {
  it("相手が 3 つ以下なら、乱数によらず全部を並びのまま出す", () => {
    expect(pickPairs([], () => 0.99)).toEqual({ picked: [], rest: [] });
    expect(pickPairs(["a", "b", "c"], () => 0.99)).toEqual({ picked: ["a", "b", "c"], rest: [] });
  });

  it("相手が 3 つを超えたら 3 つを選び、残りと分ける。どちらも並びは変えない", () => {
    expect(pickPairs(["a", "b", "c", "d"], sequence(0.8, 0, 0, 0))).toEqual({
      picked: ["b", "c", "d"],
      rest: ["a"],
    });
    expect(pickPairs(["a", "b", "c", "d", "e"], sequence(0, 0.9, 0, 0.9, 0))).toEqual({
      picked: ["a", "c", "e"],
      rest: ["b", "d"],
    });
  });

  it("乱数が端の値でも、ちょうど 3 つを選ぶ", () => {
    const pairs = ["a", "b", "c", "d", "e"];
    expect(pickPairs(pairs, () => 0).picked).toEqual(["a", "b", "c"]);
    expect(pickPairs(pairs, () => 1 - Number.EPSILON).picked).toEqual(["c", "d", "e"]);
  });

  it("どの相手も同じ割合で選ぶ", () => {
    // 0 以上 1 未満を等しく刻んだ乱数の、全部の組み合わせで数える（4・3・2・1 で割り切れる 12 刻み）
    const steps = Array.from({ length: 12 }, (_, index) => index / 12);
    const counts = new Map<string, number>();
    for (const first of steps)
      for (const second of steps)
        for (const third of steps)
          for (const pair of pickPairs(["a", "b", "c", "d"], sequence(first, second, third, 0))
            .picked)
            counts.set(pair, (counts.get(pair) ?? 0) + 1);
    const expected = (12 ** 3 * 3) / 4;
    expect(Object.fromEntries(counts)).toEqual({
      a: expected,
      b: expected,
      c: expected,
      d: expected,
    });
  });
});
