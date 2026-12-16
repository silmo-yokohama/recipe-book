// 仕様: docs/specs/data.md#食品成分表
// 食品成分表を、画面の栄養のキーに合わせた形にし、食品を探し、レシピの 1 人分の栄養を計算する。
// どの AI が登録しても同じ数字になるよう、数字はこのファイルの計算だけで出す。
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** 成分表の名前。出典としてデータにも残す */
export const TABLE_NAME = "日本食品標準成分表（八訂）増補2023年";
/** 変換したファイルの場所 */
export const FOODS_FILE = fileURLToPath(
  new URL("../../data/food-table/foods.json", import.meta.url),
);

/**
 * 画面の栄養のキー（src/domain/recipe.ts の NUTRIENT_KEYS と同じ並び）と、成分表の成分識別子。
 * 単位はキーの終わりのとおりで、成分表の単位と同じ。
 */
export const NUTRIENT_COLUMNS = /** @type {const} */ ([
  ["energyKcal", "ENERC_KCAL"],
  ["proteinG", "PROT-"],
  ["fatG", "FAT-"],
  ["carbohydrateG", "CHOCDF-"],
  ["fiberG", "FIB-"],
  ["saltG", "NACL_EQ"],
  ["vitaminAUg", "VITA_RAE"],
  ["vitaminDUg", "VITD"],
  ["vitaminEMg", "TOCPHA"],
  ["vitaminKUg", "VITK"],
  ["vitaminB1Mg", "THIA"],
  ["vitaminB2Mg", "RIBF"],
  ["niacinMg", "NE"],
  ["vitaminB6Mg", "VITB6A"],
  ["vitaminB12Ug", "VITB12"],
  ["folateUg", "FOL"],
  ["vitaminCMg", "VITC"],
  ["potassiumMg", "K"],
  ["calciumMg", "CA"],
  ["magnesiumMg", "MG"],
  ["ironMg", "FE"],
  ["zincMg", "ZN"],
]);
export const NUTRIENT_KEYS = NUTRIENT_COLUMNS.map(([key]) => key);
const REFUSE_COLUMN = "REFUSE";
const HEADER_LABEL = { number: "食品番号", name: "食品名" };

/** 1 人分の数字の小数の桁。単位ごとに、画面で出す細かさに合わせる */
const DECIMALS = { Kcal: 0, G: 1, Mg: 2, Ug: 1 };

/** セルの空白をなくす（見出しは改行や全角の空白を含む） @param {string} text */
const compact = (text) => text.normalize("NFKC").replace(/\s+/g, "");

/**
 * 成分表の値の書き方を数にする。Tr（微量）、(Tr)、(0)（推定で 0）、-（未測定）は 0、(1.2) のような推定値はその数にする。注の印 † は外す。
 * 空のセルは止める。原本の食品の行に空のセルはないので、空なら列のずれか欠けを疑う。
 * @param {string} text
 * @returns {number}
 */
export function parseAmount(text) {
  // 数の後ろの † は、成分表の注を指す印。値そのものは数のほうなので外す
  const value = compact(text).replace(/†$/, "");
  if (["-", "Tr", "(Tr)", "(0)"].includes(value)) return 0;
  const number = Number(/^\((.+)\)$/.exec(value)?.[1] ?? value);
  if (value === "" || !Number.isFinite(number) || number < 0)
    throw new Error(`成分表の値が読めない: ${text}`);
  // エクセルには 64.900000000000006 のような、小数の誤差を含んだ値で入っている
  return Number(number.toPrecision(10));
}

/**
 * エクセルの表を、食品の一覧にする。成分識別子の行を見出しとして列を決め、食品番号が 5 けたの行を食品として読む。
 * @param {string[][]} rows
 * @returns {{ number: string, name: string, refusePercent: number, amounts: number[] }[]}
 */
export function toFoods(rows) {
  const headerRow = rows.findIndex((row) => row.some((cell) => compact(cell) === "ENERC_KCAL"));
  if (headerRow === -1) throw new Error("成分識別子の行（ENERC_KCAL）が見つからない");
  const identifiers = rows[headerRow].map(compact);
  const columnOf = (identifier) => {
    const index = identifiers.indexOf(identifier);
    if (index === -1) throw new Error(`成分識別子 ${identifier} の列が見つからない`);
    return index;
  };
  const labelColumn = (label) => {
    for (const row of rows.slice(0, headerRow + 1)) {
      const index = row.findIndex((cell) => compact(cell) === label);
      if (index !== -1) return index;
    }
    throw new Error(`見出し「${label}」の列が見つからない`);
  };
  const numberColumn = labelColumn(HEADER_LABEL.number);
  const nameColumn = labelColumn(HEADER_LABEL.name);
  const refuseColumn = columnOf(REFUSE_COLUMN);
  const amountColumns = NUTRIENT_COLUMNS.map(([, identifier]) => columnOf(identifier));
  const foods = [];
  for (const row of rows.slice(headerRow + 1)) {
    const number = foodNumber(row[numberColumn] ?? "");
    if (number === null) continue;
    try {
      const name = (row[nameColumn] ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
      if (name === "") throw new Error("食品名が空");
      foods.push({
        number,
        name,
        refusePercent: parseAmount(row[refuseColumn] ?? ""),
        amounts: amountColumns.map((column) => parseAmount(row[column] ?? "")),
      });
    } catch (error) {
      throw new Error(`食品番号 ${number}: ${error.message}`);
    }
  }
  if (foods.length === 0) throw new Error("食品の行が 1 つもない");
  const seen = new Set();
  for (const food of foods) {
    if (seen.has(food.number)) throw new Error(`食品番号 ${food.number} が 2 回ある`);
    seen.add(food.number);
  }
  return foods;
}

/** 食品番号を 5 けたの文字にする。エクセルでは数として入っていて頭の 0 が落ちていることがある @param {string} cell */
function foodNumber(cell) {
  const value = compact(cell);
  return /^\d{4,5}$/.test(value) ? value.padStart(5, "0") : null;
}

/**
 * リポジトリに置く形。値は NUTRIENT_KEYS の並びの配列にして、ファイルを小さくする。
 * @param {ReturnType<typeof toFoods>} foods
 * @param {{ file: string, published: string }} source 元のエクセルのファイル名と公開日
 */
export function toTableFile(foods, source) {
  return {
    table: TABLE_NAME,
    source,
    keys: NUTRIENT_KEYS,
    foods: foods.map(({ number, name, refusePercent, amounts }) => [
      number,
      name,
      refusePercent,
      ...amounts,
    ]),
  };
}

/**
 * 変換したファイルを読み、食品番号から引ける形にする。
 * @param {string} [file]
 * @returns {Map<string, { number: string, name: string, refusePercent: number, amounts: number[] }>}
 */
export function loadFoods(file = FOODS_FILE) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  if (JSON.stringify(data.keys) !== JSON.stringify(NUTRIENT_KEYS)) {
    throw new Error(`${path.basename(file)} の栄養のキーが今の決まりと合わない。変換し直す`);
  }
  return new Map(
    data.foods.map(([number, name, refusePercent, ...amounts]) => [
      number,
      { number, name, refusePercent, amounts },
    ]),
  );
}

/** 探すときの文字のそろえ方。全角半角と、カタカナとひらがなの違いを見ない @param {string} text */
function searchable(text) {
  return compact(text)
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[[\]()<>・]/g, "");
}

/**
 * 食品名に、言葉をすべて含む食品を探す。名前の短い順（加工の少ないものが先に来やすい）に並べる。
 * @param {Iterable<{ number: string, name: string, refusePercent: number }>} foods
 * @param {string} words 空白で区切った言葉
 * @param {number} [limit]
 */
export function searchFoods(foods, words, limit = 15) {
  const terms = words.split(/\s+/).filter(Boolean).map(searchable);
  if (terms.length === 0) return [];
  return [...foods]
    .filter((food) => {
      const name = searchable(food.name);
      return terms.every((term) => name.includes(term));
    })
    .sort((a, b) => a.name.length - b.name.length || a.number.localeCompare(b.number))
    .slice(0, limit);
}

/** @param {number} value @param {string} key */
function rounded(value, key) {
  const unit = /** @type {keyof typeof DECIMALS} */ (/(Kcal|G|Mg|Ug)$/.exec(key)[1]);
  const scale = 10 ** DECIMALS[unit];
  return Math.round(value * scale) / scale;
}

/**
 * レシピの材料から、1 人分の栄養を計算する。
 * 重さ（grams）は材料に書いた量の重さで、廃棄率の分（皮、骨など）を引いてから計算する。
 * すでに食べる部分だけの重さのときは edible を true にする。
 * @param {Map<string, { number: string, name: string, refusePercent: number, amounts: number[] }>} foods
 * @param {{ servings: number, items: { food: string, grams: number, edible?: boolean, note?: string }[] }} input
 */
export function calcNutrition(foods, input) {
  const { servings, items } = input ?? {};
  if (!Number.isInteger(servings) || servings < 1)
    throw new Error("人数（servings）が 1 以上の整数でない");
  if (!Array.isArray(items) || items.length === 0) throw new Error("材料（items）がない");
  const totals = NUTRIENT_KEYS.map(() => 0);
  const basisItems = items.map((item, index) => {
    const where = `材料 ${index + 1}`;
    const food = foods.get(String(item?.food ?? ""));
    if (!food) throw new Error(`${where}: 食品番号 ${JSON.stringify(item?.food)} が成分表にない`);
    if (typeof item.grams !== "number" || !Number.isFinite(item.grams) || item.grams < 0) {
      throw new Error(`${where}: 重さ（grams）が 0 以上の数でない`);
    }
    const edibleGrams = item.edible ? item.grams : (item.grams * (100 - food.refusePercent)) / 100;
    food.amounts.forEach((amount, i) => {
      totals[i] += (amount * edibleGrams) / 100;
    });
    return {
      food: food.number,
      name: food.name,
      grams: item.grams,
      ...(item.edible ? { edible: true } : {}),
      ...(item.note ? { note: item.note } : {}),
    };
  });
  return {
    perServing: Object.fromEntries(
      NUTRIENT_KEYS.map((key, i) => [key, rounded(totals[i] / servings, key)]),
    ),
    basis: { table: TABLE_NAME, servings, items: basisItems },
  };
}
