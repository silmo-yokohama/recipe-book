// 仕様: docs/development/quality.md#テスト
// 食品成分表のスクリプトのテストで使う、小さな .xlsx を作る部分。zip と XML を手で組む。
import { deflateRawSync } from "node:zlib";

/**
 * zip を作る。deflate を true にすると縮め、false だとそのまま入れる。
 * @param {Record<string, string>} files
 * @param {{ deflate?: boolean }} [options]
 */
export function makeZip(files, { deflate = true } = {}) {
  const locals = [];
  const entries = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = Buffer.from(text, "utf8");
    const data = deflate ? deflateRawSync(raw) : raw;
    const nameBytes = Buffer.from(name, "utf8");
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(deflate ? 8 : 0, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(deflate ? 8 : 0, 10);
    entry.writeUInt32LE(data.length, 20);
    entry.writeUInt32LE(raw.length, 24);
    entry.writeUInt16LE(nameBytes.length, 28);
    entry.writeUInt32LE(offset, 42);
    locals.push(local, nameBytes, data);
    entries.push(entry, nameBytes);
    offset += local.length + nameBytes.length + data.length;
  }
  const directory = Buffer.concat(entries);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, directory, end]);
}

/** @param {string} text */
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** @param {number} index 0 から数えた列 */
const letters = (index) => {
  let n = index + 1;
  let result = "";
  while (n > 0) {
    result = String.fromCharCode(65 + ((n - 1) % 26)) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
};

/**
 * 表から .xlsx を作る。文字は共有の文字に、数に見えるものは数のセルにする。
 * @param {string[][]} rows
 */
export function makeXlsx(rows) {
  const shared = [];
  const sheetRows = rows.map((row, r) => {
    const cells = row.map((value, c) => {
      if (value === "") return "";
      const ref = `${letters(c)}${r + 1}`;
      if (/^-?\d+(\.\d+)?$/.test(value)) return `<c r="${ref}"><v>${value}</v></c>`;
      shared.push(value);
      return `<c r="${ref}" t="s"><v>${shared.length - 1}</v></c>`;
    });
    return `<row r="${r + 1}">${cells.join("")}</row>`;
  });
  return makeZip({
    "xl/workbook.xml": `<workbook xmlns:r="r"><sheets><sheet name="表全体" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<Relationships><Relationship Target="worksheets/sheet1.xml" Id="rId1" Type="t"/></Relationships>`,
    "xl/sharedStrings.xml": `<sst>${shared.map((s) => `<si><t>${escape(s)}</t></si>`).join("")}</sst>`,
    "xl/worksheets/sheet1.xml": `<worksheet><sheetData>${sheetRows.join("")}</sheetData></worksheet>`,
  });
}
