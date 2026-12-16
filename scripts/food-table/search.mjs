// 仕様: docs/specs/data.md#食品成分表
// 食品成分表から食品を探し、食品番号、名前、廃棄率を出す。栄養を計算する前に、材料に当たる食品を選ぶのに使う。
// 使い方: node scripts/food-table/search.mjs たまねぎ 生
import { runCli } from "./cli.mjs";
import { loadFoods, searchFoods } from "./food-table.mjs";

/** @param {string[]} args @param {{ log: (text: string) => void }} output @param {string} [file] */
export function main(args, output, file) {
  const words = args.join(" ");
  if (words.trim() === "")
    throw new Error("使い方: node scripts/food-table/search.mjs <言葉> [言葉…]");
  const found = searchFoods(loadFoods(file).values(), words);
  if (found.length === 0) {
    output.log(`「${words}」を含む食品はない。ひらがなや、成分表での呼び名でも探す。`);
    return;
  }
  for (const food of found)
    output.log(`${food.number}  ${food.name}（廃棄率 ${food.refusePercent}%）`);
}

runCli(import.meta.url, main);
