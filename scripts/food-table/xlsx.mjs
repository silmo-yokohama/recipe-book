// 仕様: docs/specs/data.md#食品成分表
// 食品成分表のエクセル（.xlsx）から、1 枚目のシートの表を文字の 2 次元の配列として読む。
// 部品を足さずに読むため、zip の展開と XML の読み取りを、成分表を読むのに要る分だけ自前で持つ。
import { inflateRawSync } from "node:zlib";

const END_OF_DIRECTORY = 0x06054b50;
const DIRECTORY_ENTRY = 0x02014b50;
const LOCAL_HEADER = 0x04034b50;
const METHOD = { stored: 0, deflate: 8 };

/**
 * zip の中のファイルを、名前から中身を引ける形にする。
 * @param {Buffer} zip
 * @returns {Map<string, Buffer>}
 */
export function unzip(zip) {
  const end = findEndOfDirectory(zip);
  const count = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);
  const files = new Map();
  for (let i = 0; i < count; i += 1) {
    if (zip.readUInt32LE(at) !== DIRECTORY_ENTRY) throw new Error("zip の目次が読めない");
    const method = zip.readUInt16LE(at + 10);
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const extraLength = zip.readUInt16LE(at + 30);
    const commentLength = zip.readUInt16LE(at + 32);
    const localAt = zip.readUInt32LE(at + 42);
    const name = zip.toString("utf8", at + 46, at + 46 + nameLength);
    files.set(name, readEntry(zip, localAt, method, size, name));
    at += 46 + nameLength + extraLength + commentLength;
  }
  return files;
}

/** @param {Buffer} zip */
function findEndOfDirectory(zip) {
  for (let at = zip.length - 22; at >= 0; at -= 1) {
    if (zip.readUInt32LE(at) === END_OF_DIRECTORY) return at;
  }
  throw new Error("zip の終わりの印がない");
}

/** @param {Buffer} zip @param {number} at @param {number} method @param {number} size @param {string} name */
function readEntry(zip, at, method, size, name) {
  if (zip.readUInt32LE(at) !== LOCAL_HEADER) throw new Error(`zip の中の ${name} が読めない`);
  const start = at + 30 + zip.readUInt16LE(at + 26) + zip.readUInt16LE(at + 28);
  const data = zip.subarray(start, start + size);
  if (method === METHOD.stored) return Buffer.from(data);
  if (method === METHOD.deflate) return inflateRawSync(data);
  throw new Error(`zip の中の ${name} の縮め方（${method}）は読めない`);
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** XML の文字の参照を戻す @param {string} text */
export function decodeXml(text) {
  return text.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, (_, ref) => {
    if (ref.startsWith("#x")) return String.fromCodePoint(Number.parseInt(ref.slice(2), 16));
    if (ref.startsWith("#")) return String.fromCodePoint(Number(ref.slice(1)));
    return ENTITIES[ref];
  });
}

/** <t> の中の文字をつなげる（書式付きの文字は <r> ごとに <t> が分かれる）。ふりがな（<rPh>）は除く @param {string} xml */
function textOf(xml) {
  return [...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)]
    .map((m) => decodeXml(m[1]))
    .join("");
}

/** 列の文字（A、B、…、AA）を 0 から数えた番号にする @param {string} letters */
export function columnIndex(letters) {
  return [...letters].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;
}

/**
 * シートの XML を、文字の 2 次元の配列にする。空のセルは ""。
 * @param {string} sheetXml
 * @param {string[]} sharedStrings
 * @returns {string[][]}
 */
export function sheetRows(sheetXml, sharedStrings) {
  const rows = [];
  for (const row of sheetXml.matchAll(/<row\s[^>]*?r="(\d+)"[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const cells = [];
    for (const cell of (row[2] ?? "").matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /\br="([A-Z]+)\d+"/.exec(cell[1]);
      if (!ref) continue;
      cells[columnIndex(ref[1])] = cellText(cell[1], cell[2] ?? "", sharedStrings);
    }
    rows[Number(row[1]) - 1] = Array.from(cells, (value) => value ?? "");
  }
  return Array.from(rows, (row) => row ?? []);
}

/** @param {string} attributes @param {string} inner @param {string[]} sharedStrings */
function cellText(attributes, inner, sharedStrings) {
  const type = /\bt="([^"]+)"/.exec(attributes)?.[1];
  if (type === "inlineStr") return textOf(inner);
  const value = /<v>([^<]*)<\/v>/.exec(inner)?.[1];
  if (value === undefined) return "";
  if (type === "s") {
    const shared = sharedStrings[Number(value)];
    if (shared === undefined) throw new Error(`共有の文字 ${value} がない`);
    return shared;
  }
  return decodeXml(value);
}

/**
 * .xlsx の 1 枚目のシートを読む。
 * @param {Buffer} xlsx
 * @returns {string[][]}
 */
export function readFirstSheet(xlsx) {
  const files = unzip(xlsx);
  const read = (name) => {
    const file = files.get(name);
    if (!file) throw new Error(`エクセルの中に ${name} がない`);
    return file.toString("utf8");
  };
  const workbook = read("xl/workbook.xml");
  const relationId = /<sheet\s[^>]*?r:id="([^"]+)"/.exec(workbook)?.[1];
  if (!relationId) throw new Error("エクセルにシートがない");
  const relations = read("xl/_rels/workbook.xml.rels");
  const target = [...relations.matchAll(/<Relationship\s([^>]*?)\/?>/g)]
    .map((m) => m[1])
    .find((attributes) => attributeOf(attributes, "Id") === relationId);
  const targetPath = target && attributeOf(target, "Target");
  if (!targetPath) throw new Error(`シート ${relationId} の場所がない`);
  const sheetPath = targetPath.startsWith("/") ? targetPath.slice(1) : `xl/${targetPath}`;
  const shared = files.has("xl/sharedStrings.xml")
    ? [...read("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]))
    : [];
  return sheetRows(read(sheetPath), shared);
}

/** @param {string} attributes @param {string} name */
function attributeOf(attributes, name) {
  return new RegExp(String.raw`(?:^|\s)${name}="([^"]*)"`).exec(attributes)?.[1];
}
