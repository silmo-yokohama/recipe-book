// 仕様: docs/specs/screens.md#レシピ
import { describe, expect, it } from "vitest";
import { parseStepText } from "./steps";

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
