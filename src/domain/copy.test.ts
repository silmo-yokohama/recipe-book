import { describe, expect, it } from "vitest";
import { dishCopyText } from "./copy";
import { recipeDetailPath, recipeStepsPath } from "./paths";

const ORIGIN = "https://recipe-book.example";

describe("dishCopyText", () => {
  it("料理名と料理の詳細の住所を 2 行にする", () => {
    expect(
      dishCopyText({ title: "青椒肉絲", path: recipeDetailPath("20261211-ab12"), origin: ORIGIN }),
    ).toBe("青椒肉絲\nhttps://recipe-book.example/dishes/20261211-ab12");
  });

  it("レシピの画面では、レシピの住所を写す", () => {
    expect(
      dishCopyText({ title: "青椒肉絲", path: recipeStepsPath("20261211-ab12"), origin: ORIGIN }),
    ).toBe("青椒肉絲\nhttps://recipe-book.example/dishes/20261211-ab12/recipe");
  });

  it("プレビューなど、開いているサイトの住所を使う", () => {
    expect(
      dishCopyText({
        title: "けんちん汁",
        path: "/dishes/20261212-cd34",
        origin: "https://recipe-book-git-feat.vercel.app",
      }),
    ).toBe("けんちん汁\nhttps://recipe-book-git-feat.vercel.app/dishes/20261212-cd34");
  });
});
