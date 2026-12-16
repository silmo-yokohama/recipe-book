// 仕様: docs/specs/data.md#食品成分表
import { writeFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { setupTempRoot } from "../lib/temp-root.mjs";
import { main } from "./calc.mjs";
import { toFoods, toTableFile } from "./food-table.mjs";
import { tableRows, values } from "./test-table.mjs";

const { at } = setupTempRoot("food-calc-");

describe("main", () => {
  it("材料の JSON を読み、計算した結果を JSON で出す", () => {
    const foods = toFoods(
      tableRows([{ number: "14006", name: "調合油", refuse: "0", values: values("886") }]),
    );
    writeFileSync(
      at("foods.json"),
      JSON.stringify(toTableFile(foods, { file: "a.xlsx", published: "2026-03-27" })),
    );
    writeFileSync(
      at("input.json"),
      JSON.stringify({ servings: 2, items: [{ food: "14006", grams: 10 }] }),
    );
    const log = vi.fn();
    main([at("input.json")], { log }, at("foods.json"));
    const result = JSON.parse(log.mock.calls[0][0]);
    expect(result.perServing.energyKcal).toBe(44);
    expect(result.basis.items).toEqual([{ food: "14006", name: "調合油", grams: 10 }]);
  });

  it("ファイルがないときは使い方を出す", () => {
    expect(() => main([], { log: vi.fn() }, at("foods.json"))).toThrow("使い方");
  });
});
