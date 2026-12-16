// 仕様: docs/specs/screens.md#レシピ
import { describe, expect, it } from "vitest";
import { groupByStage, ingredientGroups, numberSteps, showsPhaseName, stageColor } from "./phases";
import { makeIngredient } from "./testing";

describe("stageColor", () => {
  it("大きな区切りの順に色を使い、足りなければ最初に戻る", () => {
    expect(stageColor(0)).toBe("var(--color-stage-1)");
    expect(stageColor(3)).toBe("var(--color-stage-4)");
    expect(stageColor(4)).toBe("var(--color-stage-1)");
  });
});

describe("numberSteps", () => {
  it("フェーズをまたいで手順に通しの番号を付ける", () => {
    const phases = numberSteps([
      {
        stage: "下ごしらえ",
        name: "下味を付ける",
        ingredients: [],
        steps: [
          { text: "切る", tip: null, diagram: null },
          { text: "混ぜる", tip: null, diagram: null },
        ],
      },
      {
        stage: "調理",
        name: "焼く",
        ingredients: [],
        steps: [{ text: "焼く", tip: null, diagram: null }],
      },
    ]);
    expect(phases.map((phase) => phase.steps.map((step) => step.number))).toEqual([[1, 2], [3]]);
    expect(phases[1].steps[0].text).toBe("焼く");
  });
});

describe("groupByStage", () => {
  it("続けて並ぶ同じ大きな区切りをまとめ、区切りの順に色を付ける", () => {
    const groups = groupByStage([
      { stage: "下ごしらえ", name: "ブライン液につける" },
      { stage: "下ごしらえ", name: "衣を付ける" },
      { stage: "調理", name: "揚げる" },
      { stage: "盛り付け", name: "盛り付け" },
    ]);
    expect(groups.map((group) => [group.name, group.phases.map((phase) => phase.name)])).toEqual([
      ["下ごしらえ", ["ブライン液につける", "衣を付ける"]],
      ["調理", ["揚げる"]],
      ["盛り付け", ["盛り付け"]],
    ]);
    expect(groups.map((group) => group.color)).toEqual([
      stageColor(0),
      stageColor(1),
      stageColor(2),
    ]);
  });

  it("フェーズがなければ空", () => {
    expect(groupByStage([])).toEqual([]);
  });
});

describe("ingredientGroups", () => {
  const ingredient = makeIngredient();

  it("材料のない区切りを除き、色は除く前の区切りの順のまま", () => {
    const groups = ingredientGroups([
      { stage: "下ごしらえ", name: "下味を付ける", ingredients: [ingredient] },
      { stage: "下ごしらえ", name: "具を切る", ingredients: [] },
      { stage: "調理", name: "揚げる", ingredients: [] },
      { stage: "盛り付け", name: "添える", ingredients: [ingredient] },
    ]);
    expect(groups.map((group) => [group.name, group.phases.map((phase) => phase.name)])).toEqual([
      ["下ごしらえ", ["下味を付ける"]],
      ["盛り付け", ["添える"]],
    ]);
    expect(groups.map((group) => group.color)).toEqual([stageColor(0), stageColor(2)]);
  });

  it("どの区切りにも材料がなければ空", () => {
    expect(ingredientGroups([{ stage: "盛り付け", name: "盛り付け", ingredients: [] }])).toEqual(
      [],
    );
  });
});

describe("showsPhaseName", () => {
  it("大きな区切りと同じ名前の小さな区切りは見出しを出さない", () => {
    const [stage] = groupByStage([{ stage: "盛り付け", name: "盛り付け" }]);
    expect(showsPhaseName(stage, { name: "盛り付け" })).toBe(false);
    expect(showsPhaseName(stage, { name: "添える" })).toBe(true);
  });
});
