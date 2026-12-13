// 仕様: docs/specs/screens.md#レシピ
import { describe, expect, it } from "vitest";
import { numberSteps, phaseColor } from "./phases";

describe("phaseColor", () => {
  it("フェーズの順に色を使い、足りなければ最初に戻る", () => {
    expect(phaseColor(0)).toBe("var(--color-phase-1)");
    expect(phaseColor(3)).toBe("var(--color-phase-4)");
    expect(phaseColor(4)).toBe("var(--color-phase-1)");
  });
});

describe("numberSteps", () => {
  it("フェーズをまたいで手順に通しの番号を付ける", () => {
    const phases = numberSteps([
      { name: "下ごしらえ", ingredients: [], steps: [{ text: "切る" }, { text: "混ぜる" }] },
      { name: "調理", ingredients: [], steps: [{ text: "焼く" }] },
    ]);
    expect(phases.map((phase) => phase.steps.map((step) => step.number))).toEqual([[1, 2], [3]]);
    expect(phases[1].steps[0].text).toBe("焼く");
  });
});
