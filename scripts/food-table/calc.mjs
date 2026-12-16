// 仕様: docs/specs/data.md#食品成分表
// 材料の食品番号と重さから、1 人分の栄養を計算し、recipes.nutrition に入れる形（perServing と basis）で出す。
// 使い方: node scripts/food-table/calc.mjs <材料の JSON ファイル>
//   JSON の形: { "servings": 2, "items": [{ "food": "02017", "grams": 200, "note": "玉ねぎ 1 個" }] }
import { readFileSync } from "node:fs";
import { runCli } from "./cli.mjs";
import { calcNutrition, loadFoods } from "./food-table.mjs";

/** @param {string[]} args @param {{ log: (text: string) => void }} output @param {string} [file] */
export function main(args, output, file) {
  const [inputFile] = args;
  if (!inputFile)
    throw new Error("使い方: node scripts/food-table/calc.mjs <材料の JSON ファイル>");
  const input = JSON.parse(readFileSync(inputFile, "utf8"));
  output.log(JSON.stringify(calcNutrition(loadFoods(file), input), null, 2));
}

runCli(import.meta.url, main);
