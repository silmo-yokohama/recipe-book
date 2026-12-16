// 仕様: docs/specs/data.md#食品成分表
// リポジトリに置いた foods.json を、原本と、成分表に載っている値で確かめる。
// テスト用の小さな表は成分識別子を NUTRIENT_COLUMNS から作るので、キーと識別子の入れ違いはここで見つける。
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FOODS_FILE, loadFoods, NUTRIENT_KEYS, toFoods, toTableFile } from "./food-table.mjs";
import { readFirstSheet } from "./xlsx.mjs";

const stored = JSON.parse(readFileSync(FOODS_FILE, "utf8"));
const original = path.join(path.dirname(FOODS_FILE), stored.source.file);

describe("data/food-table/foods.json", () => {
  it("原本のエクセルから変換し直した中身と同じ", () => {
    const foods = toFoods(readFirstSheet(readFileSync(original)));
    expect(toTableFile(foods, stored.source)).toEqual(stored);
  });

  it("どの食品にも 22 個の栄養の値がある", () => {
    const foods = loadFoods();
    expect(foods.size).toBe(2538);
    for (const food of foods.values()) {
      expect(food.amounts).toHaveLength(NUTRIENT_KEYS.length);
      expect(food.amounts.every((amount) => Number.isFinite(amount) && amount >= 0)).toBe(true);
    }
  });

  it("栄養の出し方の表にある食品番号が、すべて成分表にある", () => {
    const overview = readFileSync(new URL("../../docs/specs/overview.md", import.meta.url), "utf8");
    const section = overview.slice(
      overview.indexOf("### 栄養の出し方"),
      overview.indexOf("## 直すときの流れ"),
    );
    const numbers = [...section.matchAll(/^\|[^|\n]*\|([^|\n]*)\|/gm)].flatMap(
      ([, cell]) => cell.match(/\d{5}/g) ?? [],
    );
    expect(numbers.length).toBeGreaterThan(30);
    const foods = loadFoods();
    expect(numbers.filter((number) => !foods.has(number))).toEqual([]);
  });

  // 値は成分表（八訂）増補2023年の本表から写した。栄養ごとに違う数が並ぶ食品を選び、列の入れ違いが数の違いで出るようにする
  it.each([
    [
      "06153",
      {
        energyKcal: 33,
        proteinG: 1,
        fatG: 0.1,
        carbohydrateG: 8.4,
        fiberG: 1.5,
        saltG: 0,
        vitaminAUg: 0,
        vitaminDUg: 0,
        vitaminEMg: 0,
        vitaminKUg: 0,
        vitaminB1Mg: 0.04,
        vitaminB2Mg: 0.01,
        niacinMg: 0.3,
        vitaminB6Mg: 0.14,
        vitaminB12Ug: 0,
        folateUg: 15,
        vitaminCMg: 7,
        potassiumMg: 150,
        calciumMg: 17,
        magnesiumMg: 9,
        ironMg: 0.3,
        zincMg: 0.2,
      },
    ],
    [
      "12004",
      {
        energyKcal: 142,
        proteinG: 12.2,
        fatG: 10.2,
        carbohydrateG: 0.4,
        fiberG: 0,
        saltG: 0.4,
        vitaminAUg: 210,
        vitaminDUg: 3.8,
        vitaminEMg: 1.3,
        vitaminKUg: 12,
        vitaminB1Mg: 0.06,
        vitaminB2Mg: 0.37,
        niacinMg: 3.2,
        vitaminB6Mg: 0.09,
        vitaminB12Ug: 1.1,
        folateUg: 49,
        vitaminCMg: 0,
        potassiumMg: 130,
        calciumMg: 46,
        magnesiumMg: 10,
        ironMg: 1.5,
        zincMg: 1.1,
      },
    ],
  ])("食品番号 %s の値が成分表と同じ", (number, expected) => {
    const food = loadFoods().get(number);
    expect(Object.fromEntries(NUTRIENT_KEYS.map((key, i) => [key, food.amounts[i]]))).toEqual(
      expected,
    );
  });
});
