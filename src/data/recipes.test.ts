// 仕様: docs/specs/data.md#材料と手順の形
import { describe, expect, it, vi } from "vitest";
import { UNITS } from "@/domain/testing";
import type { Json } from "./database.types";
import { loadRecipes, RecipeDataError, toRecipe, toUnit } from "./recipes";
import type { Fetch } from "./supabase";

const units = new Map(Object.values(UNITS).map((unit) => [unit.code, unit]));

function phasesWith(overrides: { ingredients?: Json[]; steps?: Json[] } = {}): Json[] {
  return [
    {
      name: "下ごしらえ",
      ingredients: overrides.ingredients ?? [
        { no: 1, name: "鶏むね肉", amount: 300, amountMax: null, unit: "g", note: "皮なし" },
        { no: 2, name: "塩", amount: null, amountMax: null, unit: "少々", note: null },
      ],
      steps: overrides.steps ?? [{ text: "{1}を切り、{2:name}をふる", diagram: null }],
    },
    {
      name: "調理",
      ingredients: [{ no: 3, name: "醤油", amount: 1.5, amountMax: null, unit: "大さじ" }],
      steps: [{ text: "{1:name}を焼き、{3}をからめる" }],
    },
  ];
}

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "20261201-aaaa",
    title: "鶏むね肉の照り焼き",
    summary: "甘辛い照り焼き",
    category: "main" as const,
    source_url: "https://youtu.be/abc",
    main_foods: ["鶏肉"],
    is_favorite: false,
    created_at: "2026-12-01T00:00:00+00:00",
    updated_at: "2026-12-02T00:00:00+00:00",
    phases: phasesWith(),
    changes_from_source: [{ what: "砂糖を減らした", why: "甘さを控えめにするため" }],
    recipe_tags: [
      { tags: { name: "甘辛", sort_order: 30 } },
      { tags: { name: "和", sort_order: 10 } },
    ],
    ...overrides,
  };
}

describe("toUnit", () => {
  it("単位の行を画面の形に直す", () => {
    expect(
      toUnit({ code: "大さじ", scalable: true, placement: "before", amount_style: "fraction" }),
    ).toEqual(UNITS.tablespoon);
  });

  it("決まりにない書き方なら止める", () => {
    expect(() =>
      toUnit({ code: "g", scalable: true, placement: "middle", amount_style: "decimal" }),
    ).toThrow(RecipeDataError);
    expect(() =>
      toUnit({ code: "g", scalable: true, placement: "after", amount_style: "roman" }),
    ).toThrow(/amount_style/);
  });
});

describe("toRecipe", () => {
  it("行を画面の形に直す", () => {
    const recipe = toRecipe(makeRow(), units);
    expect(recipe).toMatchObject({
      id: "20261201-aaaa",
      title: "鶏むね肉の照り焼き",
      category: "main",
      sourceUrl: "https://youtu.be/abc",
      tags: ["和", "甘辛"],
      createdAt: "2026-12-01T00:00:00+00:00",
      updatedAt: "2026-12-02T00:00:00+00:00",
      changesFromSource: [{ what: "砂糖を減らした", why: "甘さを控えめにするため" }],
    });
    expect(recipe.phases[0].ingredients[0]).toEqual({
      no: 1,
      name: "鶏むね肉",
      amount: 300,
      amountMax: null,
      unit: UNITS.g,
      note: "皮なし",
    });
    expect(recipe.phases[1].ingredients[0].note).toBeNull();
    expect(recipe.phases[0].steps).toEqual([{ text: "{1}を切り、{2:name}をふる" }]);
  });

  it("出典がなくてもよい", () => {
    expect(toRecipe(makeRow({ source_url: null }), units).sourceUrl).toBeNull();
  });

  it.each([
    ["材料と手順が空", { phases: [] }, /1 つもない/],
    ["フェーズに名前がない", { phases: [{ name: "", ingredients: [], steps: [] }] }, /名前/],
    ["材料が並びでない", { phases: [{ name: "a", ingredients: {}, steps: [] }] }, /並びになって/],
    ["出典の URL が読めない", { source_url: "javascript:alert(1)" }, /出典の URL/],
    ["元から変えたところに理由がない", { changes_from_source: [{ what: "x" }] }, /理由/],
    ["元から変えたところが並びでない", { changes_from_source: {} }, /並びでない/],
  ])("%s なら止める", (_, overrides, message) => {
    expect(() => toRecipe(makeRow(overrides), units)).toThrow(message);
  });

  it.each([
    ["材料が形になっていない", ["鶏肉"], /形になっていない/],
    ["番号がない", [{ name: "a", amount: 1, amountMax: null, unit: "g" }], /番号/],
    ["名前がない", [{ no: 1, name: " ", amount: 1, amountMax: null, unit: "g" }], /名前/],
    ["分量が文字", [{ no: 1, name: "a", amount: "1", amountMax: null, unit: "g" }], /分量/],
    ["補足が数", [{ no: 1, name: "a", amount: 1, amountMax: null, unit: "g", note: 1 }], /補足/],
    [
      "単位が units にない",
      [{ no: 1, name: "a", amount: 1, amountMax: null, unit: "斤" }],
      /units/,
    ],
    [
      "掛け算する単位で分量がない",
      [{ no: 1, name: "a", amount: null, amountMax: null, unit: "g" }],
      /0 より大きくない/,
    ],
    ["範囲が逆", [{ no: 1, name: "a", amount: 2, amountMax: 1, unit: "個" }], /amountMax/],
    [
      "掛け算しない単位で分量がある",
      [{ no: 1, name: "a", amount: 1, amountMax: null, unit: "少々" }],
      /分量がある/,
    ],
  ])("材料の%sなら止める", (_, ingredients, message) => {
    const row = makeRow({ phases: phasesWith({ ingredients, steps: [] }) });
    expect(() => toRecipe(row, units)).toThrow(message);
  });

  it("どのレシピのどこがおかしいかを示す", () => {
    const row = makeRow({
      phases: phasesWith({
        ingredients: [{ no: 1, name: "a", amount: 1, amountMax: null, unit: "斤" }],
      }),
    });
    expect(() => toRecipe(row, units)).toThrow("20261201-aaaa の phases[0].ingredients[0]");
  });

  it("材料の番号が重なっていたら止める", () => {
    const ingredients = [{ no: 3, name: "a", amount: 1, amountMax: null, unit: "g" }];
    expect(() =>
      toRecipe(makeRow({ phases: phasesWith({ ingredients, steps: [] }) }), units),
    ).toThrow(/重なっている: 3/);
  });

  it.each([
    ["文がない", [{ text: "" }], /文（text）がない/],
    ["ない材料を指す", [{ text: "{9}を切る" }], /\{9\}/],
    ["読めない差し込みがある", [{ text: "{1:amount}を切る" }], /読めない差し込み/],
  ])("手順の%sなら止める", (_, steps, message) => {
    expect(() => toRecipe(makeRow({ phases: phasesWith({ steps }) }), units)).toThrow(message);
  });
});

describe("loadRecipes", () => {
  it("単位とレシピを読み、画面の形にして返す", async () => {
    const fetchImpl = vi.fn<Fetch>(async (input) => {
      const url = String(input);
      const body = url.includes("/units?")
        ? Object.values(UNITS).map((unit) => ({
            code: unit.code,
            scalable: unit.scalable,
            placement: unit.placement,
            amount_style: unit.amountStyle,
          }))
        : [makeRow()];
      return new Response(JSON.stringify(body));
    });

    const recipes = await loadRecipes(fetchImpl);

    expect(recipes.map((recipe) => recipe.id)).toEqual(["20261201-aaaa"]);
    expect(recipes[0].phases[1].ingredients[0].unit).toEqual(UNITS.tablespoon);
    const recipeUrl = String(
      fetchImpl.mock.calls.find(([url]) => String(url).includes("/recipes?"))![0],
    );
    expect(recipeUrl).toContain("recipe_tags(tags(name,sort_order))");
    expect(recipeUrl).toContain("order=created_at.desc");
  });
});
