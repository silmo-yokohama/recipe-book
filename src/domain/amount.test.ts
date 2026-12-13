// 仕様: docs/specs/screens.md#人前と分量の出し方
import { describe, expect, it } from "vitest";
import { formatAmount, formatNumber, scaleAmount } from "./amount";
import { makeIngredient, UNITS } from "./testing";

describe("scaleAmount", () => {
  it("2 人分の分量を選んだ人数に直す", () => {
    expect(scaleAmount(300, 1)).toBe(150);
    expect(scaleAmount(300, 2)).toBe(300);
    expect(scaleAmount(1.5, 3)).toBe(2.25);
  });
});

describe("formatNumber（分数で出す単位）", () => {
  it.each([
    [1, "1"],
    [0.25, "1/4"],
    [0.5, "1/2"],
    [0.75, "3/4"],
    [1.5, "1と1/2"],
    [2.25, "2と1/4"],
    [1 / 3, "1/3"],
    [4 / 3, "1と1/3"],
    [2 / 3, "2/3"],
    [3.75, "3と3/4"],
  ])("%s は %s", (value, expected) => {
    expect(formatNumber(value, "fraction")).toBe(expected);
  });

  it("端数が 0.05 以内なら整数に丸める", () => {
    expect(formatNumber(2.04, "fraction")).toBe("2");
    expect(formatNumber(1.96, "fraction")).toBe("2");
  });

  it("2 つの分数に近いときは、より近いほうを出す", () => {
    expect(formatNumber(0.29, "fraction")).toBe("1/4");
    expect(formatNumber(0.3, "fraction")).toBe("1/3");
  });

  it("丸めて 0 になるほど小さい分量は 0.1 と出す", () => {
    expect(formatNumber(0.04, "fraction")).toBe("0.1");
  });

  it("近い分数がなければ小数第 1 位まで出す", () => {
    expect(formatNumber(1.6, "fraction")).toBe("1.6");
    expect(formatNumber(0.125, "fraction")).toBe("0.1");
  });
});

describe("formatNumber（小数で出す単位）", () => {
  it("10 未満は小数第 1 位まで出す", () => {
    expect(formatNumber(2.5, "decimal")).toBe("2.5");
    expect(formatNumber(1.25, "decimal")).toBe("1.3");
    expect(formatNumber(5, "decimal")).toBe("5");
  });

  it("丸めて 0 になるほど小さい分量は 0.1 と出す", () => {
    expect(formatNumber(0.04, "decimal")).toBe("0.1");
    expect(formatNumber(0.05, "decimal")).toBe("0.1");
  });

  it("10 以上は整数に丸める", () => {
    expect(formatNumber(10.4, "decimal")).toBe("10");
    expect(formatNumber(112.5, "decimal")).toBe("113");
  });
});

describe("formatAmount（大さじと小さじ）", () => {
  const teaspoons = (amount: number) =>
    formatAmount(makeIngredient({ amount, unit: UNITS.teaspoon }), 2);

  it.each([
    [1.5, "大さじ1/2"],
    [3, "大さじ1"],
    [4.5, "大さじ1と1/2"],
    [6, "大さじ2"],
  ])("小さじで大さじの半分の倍数なら大さじだけで出す: 小さじ%s は %s", (amount, expected) => {
    expect(teaspoons(amount)).toBe(expected);
  });

  it.each([
    [0.25, "小さじ1/4"],
    [0.75, "小さじ3/4"],
    [1, "小さじ1"],
    [2, "小さじ2"],
    [2.5, "小さじ2と1/2"],
  ])("大さじ1 より少なければ小さじで出す: 小さじ%s は %s", (amount, expected) => {
    expect(teaspoons(amount)).toBe(expected);
  });

  it.each([
    [3.5, "大さじ1と小さじ1/2"],
    [4, "大さじ1と小さじ1"],
    [7, "大さじ2と小さじ1"],
    [5.75, "大さじ1と小さじ2と3/4"],
  ])("大さじ1 以上は大さじの整数と残りの小さじで出す: 小さじ%s は %s", (amount, expected) => {
    expect(teaspoons(amount)).toBe(expected);
  });

  it("大さじで保存した分量も、人数を掛けたあと小さじで計算する", () => {
    const tablespoons = (amount: number, servings: number) =>
      formatAmount(makeIngredient({ amount, unit: UNITS.tablespoon }), servings);
    expect(tablespoons(1, 1)).toBe("大さじ1/2");
    expect(tablespoons(1, 3)).toBe("大さじ1と1/2");
    expect(tablespoons(2, 3)).toBe("大さじ3");
    expect(tablespoons(1, 4)).toBe("大さじ2");
    expect(tablespoons(2 / 3, 2)).toBe("小さじ2");
  });

  it("小さじの 1/4 刻みに丸め、一番小さくても小さじ1/4 と出す", () => {
    expect(formatAmount(makeIngredient({ amount: 0.25, unit: UNITS.teaspoon }), 1)).toBe(
      "小さじ1/4",
    );
    expect(formatAmount(makeIngredient({ amount: 0.08, unit: UNITS.tablespoon }), 1)).toBe(
      "小さじ1/4",
    );
    expect(teaspoons(1.1)).toBe("小さじ1");
    expect(teaspoons(1.2)).toBe("小さじ1と1/4");
  });

  it("範囲のある分量は、どちらも同じさじ 1 つなら単位を 1 回だけ書く", () => {
    expect(
      formatAmount(makeIngredient({ amount: 1, amountMax: 2, unit: UNITS.tablespoon }), 2),
    ).toBe("大さじ1〜2");
    expect(formatAmount(makeIngredient({ amount: 1, amountMax: 2, unit: UNITS.teaspoon }), 2)).toBe(
      "小さじ1〜2",
    );
  });

  it("範囲のある分量で、さじの書き方が両端で違えば両方とも書く", () => {
    expect(formatAmount(makeIngredient({ amount: 2, amountMax: 4, unit: UNITS.teaspoon }), 2)).toBe(
      "小さじ2〜大さじ1と小さじ1",
    );
  });
});

describe("formatAmount", () => {
  it("後ろに書く単位", () => {
    expect(formatAmount(makeIngredient({ amount: 300, unit: UNITS.g }), 2)).toBe("300g");
    expect(formatAmount(makeIngredient({ amount: 300, unit: UNITS.g }), 1)).toBe("150g");
  });

  it("前に書く単位", () => {
    const cup = { ...UNITS.piece, code: "カップ", placement: "before" } as const;
    expect(formatAmount(makeIngredient({ amount: 1.5, unit: cup }), 2)).toBe("カップ1と1/2");
    expect(formatAmount(makeIngredient({ amount: 1, unit: cup }), 1)).toBe("カップ1/2");
  });

  it("範囲のある分量は 〜 でつなぐ", () => {
    expect(formatAmount(makeIngredient({ amount: 1, amountMax: 2, unit: UNITS.piece }), 2)).toBe(
      "1〜2個",
    );
    expect(formatAmount(makeIngredient({ amount: 1, amountMax: 2, unit: UNITS.piece }), 3)).toBe(
      "1と1/2〜3個",
    );
  });

  it("さじでない分数の単位は 1/3 や 2/3 も出す", () => {
    expect(formatAmount(makeIngredient({ amount: 2 / 3, unit: UNITS.piece }), 1)).toBe("1/3個");
  });

  it("掛け算しない単位は分量を出さない", () => {
    expect(formatAmount(makeIngredient({ amount: null, unit: UNITS.pinch }), 4)).toBe("少々");
  });

  it("分量のない材料は単位だけを出す", () => {
    expect(formatAmount(makeIngredient({ amount: null, unit: UNITS.g }), 2)).toBe("g");
  });
});
