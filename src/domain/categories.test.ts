// 仕様: docs/specs/architecture.md#同じことを-2-か所に書かない
import { describe, expect, it } from "vitest";
import { CATEGORIES, categoryColor, categoryInfo, isCategory } from "./categories";

describe("カテゴリーの表", () => {
  it("6 つのカテゴリーを絞り込みのチップの順に持つ", () => {
    expect(CATEGORIES.map((category) => category.label)).toEqual([
      "主菜",
      "副菜",
      "汁物",
      "主食",
      "おつまみ",
      "おやつ",
    ]);
  });

  it("ID から名前と絵を引ける", () => {
    expect(categoryInfo("soup").label).toBe("汁物");
    expect(categoryInfo("soup").iconPath).toMatch(/^M/);
  });

  it("表にある ID だけをカテゴリーとみなす", () => {
    expect(isCategory("sweets")).toBe(true);
    expect(isCategory("dessert")).toBe(false);
  });

  it("色はテーマの変数を指す", () => {
    expect(categoryColor("main")).toBe("var(--color-category-main)");
  });
});
