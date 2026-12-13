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
    expect(formatAmount(makeIngredient({ amount: 0.08, unit: UNITS.tablespoon }), 1)).toBe(
      "大さじ0.1",
    );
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

describe("formatAmount", () => {
  it("後ろに書く単位", () => {
    expect(formatAmount(makeIngredient({ amount: 300, unit: UNITS.g }), 2)).toBe("300g");
    expect(formatAmount(makeIngredient({ amount: 300, unit: UNITS.g }), 1)).toBe("150g");
  });

  it("前に書く単位", () => {
    expect(formatAmount(makeIngredient({ amount: 1.5, unit: UNITS.tablespoon }), 2)).toBe(
      "大さじ1と1/2",
    );
    expect(formatAmount(makeIngredient({ amount: 1, unit: UNITS.tablespoon }), 1)).toBe(
      "大さじ1/2",
    );
  });

  it("範囲のある分量は 〜 でつなぐ", () => {
    expect(formatAmount(makeIngredient({ amount: 1, amountMax: 2, unit: UNITS.piece }), 2)).toBe(
      "1〜2個",
    );
    expect(
      formatAmount(makeIngredient({ amount: 1, amountMax: 2, unit: UNITS.tablespoon }), 3),
    ).toBe("大さじ1と1/2〜3");
  });

  it("掛け算しない単位は分量を出さない", () => {
    expect(formatAmount(makeIngredient({ amount: null, unit: UNITS.pinch }), 4)).toBe("少々");
  });

  it("分量のない材料は単位だけを出す", () => {
    expect(formatAmount(makeIngredient({ amount: null, unit: UNITS.g }), 2)).toBe("g");
  });
});
