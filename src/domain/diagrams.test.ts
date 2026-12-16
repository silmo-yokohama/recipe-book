// 仕様: docs/specs/screens.md#手順の図解
import { describe, expect, it } from "vitest";
import { cutStyle, flowBars, formatMinutes, MIN_SEGMENT_PERCENT, totalMinutes } from "./diagrams";

describe("cutStyle", () => {
  it.each([
    ["輪切り", "ring"],
    ["半月切り", "half-moon"],
    ["いちょう切り", "ginkgo"],
    ["薄切り", "slice"],
    ["斜め切り", "diagonal"],
    ["せん切り", "julienne"],
    ["千切り", "julienne"],
    ["細切り", "julienne"],
    ["みじん切り", "mince"],
    ["くし切り", "wedge"],
    ["くし形切り", "wedge"],
    ["角切り", "dice"],
    ["さいの目切り", "dice"],
  ])("%s は %s で描く", (name, pattern) => {
    expect(cutStyle(name)).toEqual({ pattern, note: null, fiber: null });
  });

  it("かっこの中は添え書きにし、繊維の向きを読む", () => {
    expect(cutStyle("薄切り（繊維に沿って）")).toEqual({
      pattern: "slice",
      note: "繊維に沿って",
      fiber: "along",
    });
    expect(cutStyle("薄切り（繊維に直角）")).toEqual({
      pattern: "slice",
      note: "繊維に直角",
      fiber: "across",
    });
    expect(cutStyle("せん切り(繊維を断つ)").fiber).toBe("across");
  });

  it("繊維の話でない添え書きは、向きを決めない", () => {
    expect(cutStyle("輪切り（5mm 厚）")).toEqual({ pattern: "ring", note: "5mm 厚", fiber: null });
  });

  it("用意していない切り方は描き方を null にする", () => {
    expect(cutStyle("乱切り")).toEqual({ pattern: null, note: null, fiber: null });
    expect(cutStyle("toString").pattern).toBeNull();
  });
});

describe("flowBars", () => {
  it("短い区間にも最低限の幅を取り、残りを分数で分ける", () => {
    const bars = flowBars([
      { label: "具を煮る", minutes: 5 },
      { label: "山椒を入れて煮る", minutes: 15 },
    ]);
    const rest = 100 - MIN_SEGMENT_PERCENT * 2;
    expect(bars.map((bar) => bar.percent)).toEqual([
      MIN_SEGMENT_PERCENT + rest / 4,
      MIN_SEGMENT_PERCENT + (rest * 3) / 4,
    ]);
    expect(bars[0].label).toBe("具を煮る");
  });

  it("幅を合わせると 100 になる", () => {
    const bars = flowBars([
      { label: "a", minutes: 5 },
      { label: "b", minutes: 15 },
      { label: "c", minutes: 3 },
      { label: "d", minutes: 30 },
    ]);
    expect(bars.reduce((sum, bar) => sum + bar.percent, 0)).toBeCloseTo(100, 10);
  });

  it("区間が多くても、最低限の幅で 100 を超えない", () => {
    const bars = flowBars(Array.from({ length: 10 }, () => ({ label: "x", minutes: 1 })));
    expect(bars.map((bar) => bar.percent)).toEqual(Array(10).fill(10));
  });
});

describe("totalMinutes", () => {
  it("分数を足す", () => {
    expect(
      totalMinutes([
        { label: "a", minutes: 5 },
        { label: "b", minutes: 2.5 },
      ]),
    ).toBe(7.5);
  });
});

describe("formatMinutes", () => {
  it.each([
    [5, "5分"],
    [12.5, "12.5分"],
    [0.7 + 0.2, "0.9分"],
    [1 / 3, "0.3分"],
    [0.01, "0.1分"],
  ])("%s 分は「%s」", (minutes, text) => {
    expect(formatMinutes(minutes)).toBe(text);
  });
});
