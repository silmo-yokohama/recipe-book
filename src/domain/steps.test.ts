// 仕様: docs/specs/screens.md#レシピ
import { describe, expect, it } from "vitest";
import { ingredientsByNumber, parseStepText, renderStep } from "./steps";
import { makeIngredient, UNITS } from "./testing";

describe("parseStepText", () => {
  it("差し込みのない文はそのまま 1 つにする", () => {
    expect(parseStepText("中火で 3 分焼く")).toEqual([{ kind: "text", text: "中火で 3 分焼く" }]);
  });

  it("{3} は名前と分量、{3:name} は名前だけを差し込む", () => {
    expect(parseStepText("{1}を切り、{12:name}をまぶす")).toEqual([
      { kind: "ingredient", no: 1, withAmount: true },
      { kind: "text", text: "を切り、" },
      { kind: "ingredient", no: 12, withAmount: false },
      { kind: "text", text: "をまぶす" },
    ]);
  });

  it("続けて並んだ差し込みも分ける", () => {
    expect(parseStepText("{2}{3}を混ぜる")).toEqual([
      { kind: "ingredient", no: 2, withAmount: true },
      { kind: "ingredient", no: 3, withAmount: true },
      { kind: "text", text: "を混ぜる" },
    ]);
  });

  it("決まりに合わない括弧は文字のまま残す", () => {
    expect(parseStepText("{a}と{3:amount}")).toEqual([{ kind: "text", text: "{a}と{3:amount}" }]);
  });

  it("空の文は何も返さない", () => {
    expect(parseStepText("")).toEqual([]);
  });
});

const water = makeIngredient({ no: 1, name: "水", amount: 250, unit: UNITS.g });
const salt = makeIngredient({ no: 2, name: "塩", amount: null, unit: UNITS.pinch });
const soy = makeIngredient({ no: 3, name: "しょうゆ", amount: 1, unit: UNITS.tablespoon });
const phases = [
  { stage: "下ごしらえ", name: "下ごしらえ", ingredients: [water, salt], steps: [] },
  { stage: "調理", name: "調理", ingredients: [soy], steps: [] },
];

describe("ingredientsByNumber", () => {
  it("全フェーズの材料を番号で引けるようにする", () => {
    const byNumber = ingredientsByNumber(phases);
    expect([...byNumber.keys()]).toEqual([1, 2, 3]);
    expect(byNumber.get(3)).toBe(soy);
  });
});

describe("renderStep", () => {
  const byNumber = ingredientsByNumber(phases);

  it("{3} は名前と、選んだ人数の分量を差し込む", () => {
    expect(renderStep("{1}を沸かし、{3}を足す", byNumber, 4)).toEqual([
      { kind: "ingredient", text: "水 500g" },
      { kind: "text", text: "を沸かし、" },
      { kind: "ingredient", text: "しょうゆ 大さじ2" },
      { kind: "text", text: "を足す" },
    ]);
  });

  it("{3:name} は名前だけを差し込む", () => {
    expect(renderStep("{3:name}で味を見る", byNumber, 2)).toEqual([
      { kind: "ingredient", text: "しょうゆ" },
      { kind: "text", text: "で味を見る" },
    ]);
  });

  it("掛け算しない単位は、分量の代わりに単位を出す", () => {
    expect(renderStep("{2}をふる", byNumber, 3)).toEqual([
      { kind: "ingredient", text: "塩 少々" },
      { kind: "text", text: "をふる" },
    ]);
  });

  it("ない材料を指していたら止める", () => {
    expect(() => renderStep("{9}を足す", byNumber, 2)).toThrow("手順が指す材料がない: 9");
  });
});
