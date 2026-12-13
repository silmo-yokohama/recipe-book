// 仕様: docs/specs/architecture.md#ページの作り方
import { cacheLife } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeRecipe } from "@/domain/testing";
import { getAllRecipes, getRecipe, NO_RECIPE_ID, recipeIdParams } from "./catalog";
import { loadRecipes } from "./recipes";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));
vi.mock("./recipes", () => ({ loadRecipes: vi.fn() }));

const first = makeRecipe({ id: "20260720-7hby" });
const second = makeRecipe({ id: "20260709-uyu8" });

beforeEach(() => {
  vi.mocked(loadRecipes).mockResolvedValue([first, second]);
});

describe("getAllRecipes", () => {
  it("読み出しの層が返したレシピをそのまま返す", async () => {
    await expect(getAllRecipes()).resolves.toEqual([first, second]);
  });

  it("開くたびに読み直さないよう、一番長く使い回す指定をする", async () => {
    await getAllRecipes();
    expect(vi.mocked(cacheLife)).toHaveBeenCalledWith("max");
  });
});

describe("getRecipe", () => {
  it("ID のレシピを返す", async () => {
    await expect(getRecipe("20260709-uyu8")).resolves.toBe(second);
  });

  it("ない ID なら null を返す", async () => {
    await expect(getRecipe("20260101-none")).resolves.toBeNull();
  });
});

describe("recipeIdParams", () => {
  it("全部のレシピの ID を返す", async () => {
    await expect(recipeIdParams()).resolves.toEqual([
      { id: "20260720-7hby" },
      { id: "20260709-uyu8" },
    ]);
  });

  it("レシピがなければ、見つからないページになる ID を 1 つ返す", async () => {
    vi.mocked(loadRecipes).mockResolvedValue([]);
    await expect(recipeIdParams()).resolves.toEqual([{ id: NO_RECIPE_ID }]);
  });
});
