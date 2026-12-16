// 仕様: docs/specs/screens.md#ページの住所
import { describe, expect, it } from "vitest";
import { LIST_PATH, listPath, parseListEntry, recipeDetailPath, recipeStepsPath } from "./paths";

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

describe("絞り込みをかけた一覧の住所", () => {
  it("何もなければ一覧の住所のまま", () => {
    expect(listPath()).toBe("/");
    expect(listPath({ category: null, tags: [] })).toBe("/");
  });

  it("カテゴリーは ?category=、タグは ?tag= を重ねる", () => {
    const path = listPath({ category: "main", tags: ["和", "甘辛"] });
    expect(path).toBe("/?category=main&tag=%E5%92%8C&tag=%E7%94%98%E8%BE%9B");
    expect(parseListEntry(path.slice(path.indexOf("?")))).toEqual({
      category: "main",
      tags: ["和", "甘辛"],
    });
  });

  it("知らないカテゴリー、空のタグ、重なったタグは読まない", () => {
    expect(parseListEntry("?category=dessert&tag=&tag=和&tag=和")).toEqual({
      category: null,
      tags: ["和"],
    });
    expect(parseListEntry("")).toEqual({ category: null, tags: [] });
  });
});
