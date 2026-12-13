// 仕様: docs/specs/screens.md#ページの住所
import { describe, expect, it } from "vitest";
import { LIST_PATH, recipeDetailPath, recipeStepsPath } from "./paths";

describe("ページの住所", () => {
  it("一覧は /", () => {
    expect(LIST_PATH).toBe("/");
  });

  it("料理の詳細は /recipes/（ID）、レシピは /recipes/（ID）/recipe", () => {
    expect(recipeDetailPath("20261213-k7m2")).toBe("/recipes/20261213-k7m2");
    expect(recipeStepsPath("20261213-k7m2")).toBe("/recipes/20261213-k7m2/recipe");
  });

  it("ID に住所で使えない文字があっても崩さない", () => {
    expect(recipeDetailPath("a/b")).toBe("/recipes/a%2Fb");
  });
});
