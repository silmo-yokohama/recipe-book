// 仕様: docs/development/quality.md#テスト
// 食品成分表のスクリプトのテストで使う、成分表に似せた小さな表。
import { NUTRIENT_COLUMNS } from "./food-table.mjs";

const IDENTIFIERS = NUTRIENT_COLUMNS.map(([, identifier]) => identifier);

/**
 * 成分表のエクセルに似せた表。見出しの行、成分識別子の行、食品の行の順。
 * 食品の値は、栄養のキーの並びの値を渡す（文字のまま入る）。
 * @param {{ number: string, name: string, refuse: string, values: string[] }[]} foods
 */
export function tableRows(foods) {
  return [
    ["日本食品標準成分表（八訂）増補2023年"],
    ["食品群", "食品番号", "索引番号", "食 品 名", "廃 棄 率", "エネルギー"],
    ["", "", "", "", " REFUSE", ...IDENTIFIERS.map((id, i) => (i === 0 ? `${id}\n` : id))],
    ["", "単位", "", "", "%", "kcal"],
    ...foods.map((food) => ["01", food.number, "1", food.name, food.refuse, ...food.values]),
  ];
}

/** 22 個の値。最初の数個だけ渡し、残りは 0 にする @param {string[]} first */
export const values = (...first) => [
  ...first,
  ...Array(IDENTIFIERS.length - first.length).fill("0"),
];
