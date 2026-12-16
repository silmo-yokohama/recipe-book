// 仕様: docs/specs/data.md#食品成分表
// 文部科学省の食品成分表のエクセルを、リポジトリで使う形（data/food-table/foods.json）に変える。
// 成分表が改訂されたら、新しいエクセルを置き換えてから動かす。
// 使い方: node scripts/food-table/convert.mjs <エクセル> <公開日 YYYY-MM-DD> [出力先]
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runCli } from "./cli.mjs";
import { FOODS_FILE, toFoods, toTableFile } from "./food-table.mjs";
import { readFirstSheet } from "./xlsx.mjs";

/**
 * 変換したファイルの中身。1 行に 1 食品にして、差分を読みやすくする。
 * @param {ReturnType<typeof toTableFile>} table
 */
export function formatTableFile(table) {
  const { foods, ...head } = table;
  const lines = foods.map((food) => `    ${JSON.stringify(food)}`);
  const headText = JSON.stringify(head, null, 2).replace(/\n}$/, "");
  return `${headText},\n  "foods": [\n${lines.join(",\n")}\n  ]\n}\n`;
}

/** @param {string[]} args @param {{ log: (text: string) => void }} output */
export function main(args, output) {
  const [xlsxFile, published, outFile = FOODS_FILE] = args;
  if (!xlsxFile || !/^\d{4}-\d{2}-\d{2}$/.test(published ?? "")) {
    throw new Error(
      "使い方: node scripts/food-table/convert.mjs <エクセル> <公開日 YYYY-MM-DD> [出力先]",
    );
  }
  const foods = toFoods(readFirstSheet(readFileSync(xlsxFile)));
  writeFileSync(
    outFile,
    formatTableFile(toTableFile(foods, { file: path.basename(xlsxFile), published })),
  );
  output.log(`${foods.length} 食品を ${outFile} に書いた。`);
}

runCli(import.meta.url, main);
