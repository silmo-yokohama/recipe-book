// 仕様: docs/specs/data.md#食品成分表
import { writeFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setupTempRoot } from "../lib/temp-root.mjs";
import { toFoods, toTableFile } from "./food-table.mjs";
import { main } from "./search.mjs";
import { tableRows, values } from "./test-table.mjs";

const { at } = setupTempRoot("food-search-");

describe("main", () => {
  beforeEach(() => {
    const foods = toFoods(
      tableRows([{ number: "06153", name: "たまねぎ りん茎 生", refuse: "6", values: values() }]),
    );
    writeFileSync(
      at("foods.json"),
      JSON.stringify(toTableFile(foods, { file: "a.xlsx", published: "2026-03-27" })),
    );
  });

  it("見つかった食品を、番号、名前、廃棄率で出す", () => {
    const log = vi.fn();
    main(["タマネギ", "生"], { log }, at("foods.json"));
    expect(log.mock.calls).toEqual([["06153  たまねぎ りん茎 生（廃棄率 6%）"]]);
  });

  it("見つからないときは、探し方の助けを出す", () => {
    const log = vi.fn();
    main(["玉ねぎ"], { log }, at("foods.json"));
    expect(log.mock.calls).toEqual([
      ["「玉ねぎ」を含む食品はない。ひらがなや、成分表での呼び名でも探す。"],
    ]);
  });

  it("言葉がないときは使い方を出す", () => {
    expect(() => main([], { log: vi.fn() }, at("foods.json"))).toThrow("使い方");
  });
});
