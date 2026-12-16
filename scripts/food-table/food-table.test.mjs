// 仕様: docs/specs/data.md#食品成分表
import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NUTRIENT_KEYS as SCREEN_KEYS } from "../../src/domain/recipe.ts";
import { setupTempRoot } from "../lib/temp-root.mjs";
import {
  calcNutrition,
  loadFoods,
  NUTRIENT_KEYS,
  parseAmount,
  searchFoods,
  TABLE_NAME,
  toFoods,
  toTableFile,
} from "./food-table.mjs";
import { tableRows, values } from "./test-table.mjs";

const ONION = {
  number: "06153",
  name: "＜野菜類＞　たまねぎ類　たまねぎ　りん茎　生",
  refuse: "6",
  values: values("33", "1.0", "0.1"),
};
const OIL = { number: "14006", name: "調合油", refuse: "0", values: values("886", "0", "100") };

describe("NUTRIENT_KEYS", () => {
  it("画面の栄養のキーと同じ並び", () => {
    expect(NUTRIENT_KEYS).toEqual([...SCREEN_KEYS]);
  });
});

describe("parseAmount", () => {
  it("数と、推定値の ( ) を読む", () => {
    expect([
      parseAmount("12.5"),
      parseAmount("(1.2)"),
      parseAmount(" 3 "),
      parseAmount("０．５"),
      parseAmount("14.0†"),
      parseAmount("64.900000000000006"),
      parseAmount("1E-2"),
    ]).toEqual([12.5, 1.2, 3, 0.5, 14, 64.9, 0.01]);
  });

  it("微量、推定で 0、未測定は 0 にする", () => {
    expect(["Tr", "(Tr)", "(0)", "-"].map(parseAmount)).toEqual([0, 0, 0, 0]);
  });

  it("読めない値と負の数を知らせる", () => {
    expect(() => parseAmount("*")).toThrow("成分表の値が読めない: *");
    expect(() => parseAmount("-1")).toThrow("成分表の値が読めない");
    expect(() => parseAmount(" ")).toThrow("成分表の値が読めない");
  });
});

describe("toFoods", () => {
  it("食品番号が 5 けたの行を食品として読み、名前の空白をそろえる", () => {
    const rows = tableRows([ONION, { ...OIL, number: "1001" }]);
    rows.push(["", "注", "", "これは食品の行ではない"]);
    expect(toFoods(rows)).toEqual([
      {
        number: "06153",
        name: "<野菜類> たまねぎ類 たまねぎ りん茎 生",
        refusePercent: 6,
        amounts: values("33", "1.0", "0.1").map(Number),
      },
      {
        number: "01001",
        name: "調合油",
        refusePercent: 0,
        amounts: values("886", "0", "100").map(Number),
      },
    ]);
  });

  it("見出しや列が見つからないことを知らせる", () => {
    expect(() => toFoods([["a"]])).toThrow("成分識別子の行（ENERC_KCAL）が見つからない");
    const noZinc = tableRows([ONION]);
    noZinc[2] = noZinc[2].map((cell) => (cell === "ZN" ? "" : cell));
    expect(() => toFoods(noZinc)).toThrow("成分識別子 ZN の列が見つからない");
    const noName = tableRows([ONION]);
    noName[1][3] = "";
    expect(() => toFoods(noName)).toThrow("見出し「食品名」の列が見つからない");
  });

  it("食品がない、値が読めない、番号が重なることを知らせる", () => {
    expect(() => toFoods(tableRows([]))).toThrow("食品の行が 1 つもない");
    expect(() => toFoods(tableRows([{ ...ONION, refuse: "?" }]))).toThrow(
      "食品番号 06153: 成分表の値が読めない: ?",
    );
    expect(() => toFoods(tableRows([ONION, ONION]))).toThrow("食品番号 06153 が 2 回ある");
  });

  it("空のセルや足りないセルがあると止める", () => {
    const short = tableRows([ONION]);
    short[4] = short[4].slice(0, 4);
    expect(() => toFoods(short)).toThrow("食品番号 06153: 成分表の値が読めない");
    const noName = tableRows([{ ...ONION, name: " " }]);
    expect(() => toFoods(noName)).toThrow("食品番号 06153: 食品名が空");
    const blank = tableRows([{ ...ONION, values: values("33", "") }]);
    expect(() => toFoods(blank)).toThrow("食品番号 06153: 成分表の値が読めない");
  });
});

describe("toTableFile と loadFoods", () => {
  const { at } = setupTempRoot("food-table-");

  it("書いた形を読み戻せる", () => {
    const foods = toFoods(tableRows([ONION, OIL]));
    const table = toTableFile(foods, { file: "a.xlsx", published: "2026-03-27" });
    expect(table.table).toBe(TABLE_NAME);
    expect(table.foods[0].slice(0, 3)).toEqual(["06153", foods[0].name, 6]);
    writeFileSync(at("foods.json"), JSON.stringify(table));
    expect(loadFoods(at("foods.json")).get("14006")).toEqual(foods[1]);
  });

  it("栄養のキーが今と違うファイルは読まない", () => {
    writeFileSync(at("foods.json"), JSON.stringify({ keys: ["energyKcal"], foods: [] }));
    expect(() => loadFoods(at("foods.json"))).toThrow(
      "foods.json の栄養のキーが今の決まりと合わない",
    );
  });
});

describe("searchFoods", () => {
  const foods = [
    { number: "06153", name: "<野菜類> たまねぎ類 たまねぎ りん茎 生", refusePercent: 6 },
    { number: "06154", name: "<野菜類> たまねぎ類 たまねぎ りん茎 水さらし", refusePercent: 0 },
    { number: "06156", name: "たまねぎ類 赤たまねぎ りん茎 生", refusePercent: 8 },
    { number: "17012", name: "<調味料類> (食塩類) 食塩", refusePercent: 0 },
  ];

  it("言葉をすべて含む食品を、名前の短い順に出す", () => {
    expect(searchFoods(foods, "たまねぎ 生").map((f) => f.number)).toEqual(["06156", "06153"]);
  });

  it("カタカナとひらがな、かっこの有無を区別しない", () => {
    expect(searchFoods(foods, "タマネギ　水さらし").map((f) => f.number)).toEqual(["06154"]);
    expect(searchFoods(foods, "食塩類").map((f) => f.number)).toEqual(["17012"]);
  });

  it("名前の長さが同じなら番号の順にし、数を絞る", () => {
    const same = [
      { number: "2", name: "ab", refusePercent: 0 },
      { number: "1", name: "ac", refusePercent: 0 },
    ];
    expect(searchFoods(same, "a").map((f) => f.number)).toEqual(["1", "2"]);
    expect(searchFoods(same, "a", 1)).toHaveLength(1);
  });

  it("空の言葉では何も出さない", () => {
    expect(searchFoods(foods, "  ")).toEqual([]);
  });
});

describe("calcNutrition", () => {
  const foods = new Map(toFoods(tableRows([ONION, OIL])).map((food) => [food.number, food]));

  it("廃棄率を引いた重さで足し、人数で割り、単位ごとに丸める", () => {
    const result = calcNutrition(foods, {
      servings: 2,
      items: [
        { food: "06153", grams: 200, note: "玉ねぎ 1 個" },
        { food: "14006", grams: 13, edible: true },
      ],
    });
    // たまねぎ 200g × 94% = 188g、油 13g
    expect(result.perServing.energyKcal).toBe(Math.round((33 * 1.88 + 886 * 0.13) / 2));
    expect(result.perServing.proteinG).toBe(0.9);
    expect(result.perServing.fatG).toBe(6.6);
    expect(Object.keys(result.perServing)).toEqual(NUTRIENT_KEYS);
    expect(result.basis).toEqual({
      table: TABLE_NAME,
      servings: 2,
      items: [
        {
          food: "06153",
          name: "＜野菜類＞　たまねぎ類　たまねぎ　りん茎　生"
            .normalize("NFKC")
            .replace(/\s+/g, " "),
          grams: 200,
          note: "玉ねぎ 1 個",
        },
        { food: "14006", name: "調合油", grams: 13, edible: true },
      ],
    });
  });

  it("ミリグラムは小数 2 けた、マイクログラムは 1 けたに丸める", () => {
    const vitamins = new Map([
      [
        "1",
        {
          number: "1",
          name: "a",
          refusePercent: 0,
          amounts: NUTRIENT_KEYS.map((key) =>
            key.endsWith("Mg") ? 0.123 : key.endsWith("Ug") ? 1.26 : 0,
          ),
        },
      ],
    ]);
    const { perServing } = calcNutrition(vitamins, {
      servings: 1,
      items: [{ food: "1", grams: 100 }],
    });
    expect([perServing.vitaminB1Mg, perServing.vitaminAUg]).toEqual([0.12, 1.3]);
  });

  it("人数、材料、食品番号、重さがおかしいことを知らせる", () => {
    expect(() => calcNutrition(foods, undefined)).toThrow("人数（servings）が 1 以上の整数でない");
    expect(() => calcNutrition(foods, { servings: 1.5, items: [] })).toThrow("人数");
    expect(() => calcNutrition(foods, { servings: 2, items: [] })).toThrow("材料（items）がない");
    expect(() =>
      calcNutrition(foods, { servings: 2, items: [{ food: "99999", grams: 1 }] }),
    ).toThrow('材料 1: 食品番号 "99999" が成分表にない');
    expect(() => calcNutrition(foods, { servings: 2, items: [null] })).toThrow(
      "材料 1: 食品番号 undefined が成分表にない",
    );
    expect(() =>
      calcNutrition(foods, { servings: 2, items: [{ food: "14006", grams: -1 }] }),
    ).toThrow("材料 1: 重さ（grams）が 0 以上の数でない");
  });
});
