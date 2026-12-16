// 仕様: docs/specs/data.md#食品成分表
import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { setupTempRoot } from "../lib/temp-root.mjs";
import { formatTableFile, main } from "./convert.mjs";
import { loadFoods } from "./food-table.mjs";
import { tableRows, values } from "./test-table.mjs";
import { makeXlsx } from "./test-xlsx.mjs";

const { at } = setupTempRoot("food-convert-");

describe("formatTableFile", () => {
  it("1 行に 1 食品の JSON にする", () => {
    const text = formatTableFile({
      table: "表",
      source: { file: "a.xlsx", published: "2026-03-27" },
      keys: ["k"],
      foods: [
        ["1", "a", 0, 1],
        ["2", "b", 5, 2],
      ],
    });
    expect(text).toBe(
      `{\n  "table": "表",\n  "source": {\n    "file": "a.xlsx",\n    "published": "2026-03-27"\n  },\n  "keys": [\n    "k"\n  ],\n  "foods": [\n    ["1","a",0,1],\n    ["2","b",5,2]\n  ]\n}\n`,
    );
    expect(JSON.parse(text).foods).toEqual([
      ["1", "a", 0, 1],
      ["2", "b", 5, 2],
    ]);
  });
});

describe("main", () => {
  it("エクセルを読み、変換したファイルを書く", () => {
    writeFileSync(
      at("table.xlsx"),
      makeXlsx(
        tableRows([
          {
            number: "06153",
            name: "たまねぎ 生",
            refuse: "6",
            values: values("33", "(1.0)", "Tr"),
          },
        ]),
      ),
    );
    const log = vi.fn();
    main([at("table.xlsx"), "2026-03-27", at("foods.json")], { log });
    expect(log.mock.calls).toEqual([[`1 食品を ${at("foods.json")} に書いた。`]]);
    expect(JSON.parse(readFileSync(at("foods.json"), "utf8")).source).toEqual({
      file: "table.xlsx",
      published: "2026-03-27",
    });
    expect(loadFoods(at("foods.json")).get("06153")?.amounts.slice(0, 3)).toEqual([33, 1, 0]);
  });

  it("引数が足りない、公開日の形が違うときは使い方を出す", () => {
    const log = vi.fn();
    expect(() => main([], { log })).toThrow("使い方");
    expect(() => main(["a.xlsx", "2026/03/27"], { log })).toThrow("使い方");
  });
});
