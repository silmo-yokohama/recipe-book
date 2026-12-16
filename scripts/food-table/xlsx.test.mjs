// 仕様: docs/specs/data.md#食品成分表
import { describe, expect, it } from "vitest";
import { makeXlsx, makeZip } from "./test-xlsx.mjs";
import { columnIndex, decodeXml, readFirstSheet, sheetRows, unzip } from "./xlsx.mjs";

/** zip の目次の始まり（終わりの印の 16 バイト目に書いてある） @param {Buffer} zip */
const directoryAt = (zip) => zip.readUInt32LE(zip.length - 6);

describe("unzip", () => {
  it("縮めたファイルも、そのまま入れたファイルも読む", () => {
    for (const deflate of [true, false]) {
      const files = unzip(makeZip({ "a.txt": "あいう", "b/c.xml": "<x/>" }, { deflate }));
      expect(files.get("a.txt")?.toString()).toBe("あいう");
      expect(files.get("b/c.xml")?.toString()).toBe("<x/>");
    }
  });

  it("zip でないもの、壊れた zip、知らない縮め方を知らせる", () => {
    expect(() => unzip(Buffer.alloc(40))).toThrow("zip の終わりの印がない");
    const broken = makeZip({ "a.txt": "a" });
    broken.writeUInt32LE(0, directoryAt(broken));
    expect(() => unzip(broken)).toThrow("zip の目次が読めない");
    const badLocal = makeZip({ "a.txt": "a" });
    badLocal.writeUInt32LE(0, 0);
    expect(() => unzip(badLocal)).toThrow("zip の中の a.txt が読めない");
    const badMethod = makeZip({ "a.txt": "a" }, { deflate: false });
    badMethod.writeUInt16LE(9, directoryAt(badMethod) + 10);
    expect(() => unzip(badMethod)).toThrow("縮め方（9）は読めない");
  });
});

describe("decodeXml", () => {
  it("文字の参照を戻す", () => {
    expect(decodeXml("a&amp;b&lt;c&gt;&quot;&apos;&#12354;&#x3044;")).toBe("a&b<c>\"'あい");
  });
});

describe("columnIndex", () => {
  it("列の文字を 0 からの番号にする", () => {
    expect([columnIndex("A"), columnIndex("Z"), columnIndex("AA"), columnIndex("BI")]).toEqual([
      0, 25, 26, 60,
    ]);
  });
});

describe("sheetRows", () => {
  it("共有の文字、そのままの文字、文字のセル、空のセルと空の行を読む", () => {
    const xml =
      `<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="inlineStr"><is><r><t>た</t></r><r><t>まご</t></r></is></c></row>` +
      `<row r="3" spans="1:2"><c r="A3"><v>1.5</v></c><c r="B3" t="str"><v>a&amp;b</v></c><c r="C3" s="1"/><c r="D3" t="s"></c></row>` +
      `<row r="4"/>`;
    expect(sheetRows(xml, ["食品名"])).toEqual([
      ["食品名", "", "たまご"],
      [],
      ["1.5", "a&b", "", ""],
      [],
    ]);
  });

  it("ない共有の文字を知らせる", () => {
    expect(() => sheetRows(`<row r="1"><c r="A1" t="s"><v>3</v></c></row>`, [])).toThrow(
      "共有の文字 3 がない",
    );
  });

  it("場所の書いていないセルは飛ばす", () => {
    expect(sheetRows(`<row r="1"><c t="s"><v>0</v></c></row>`, ["x"])).toEqual([[]]);
  });
});

describe("readFirstSheet", () => {
  it("1 枚目のシートを読む", () => {
    expect(
      readFirstSheet(
        makeXlsx([
          ["食品番号", "食品名"],
          ["01001", "アマランサス　玄穀"],
        ]),
      ),
    ).toEqual([
      ["食品番号", "食品名"],
      ["01001", "アマランサス　玄穀"],
    ]);
  });

  it("共有の文字がないエクセルと、場所が / で始まるシートも読む", () => {
    const xlsx = makeZip({
      "xl/workbook.xml": `<workbook><sheets><sheet name="a" r:id="rId9"/></sheets></workbook>`,
      "xl/_rels/workbook.xml.rels": `<Relationships><Relationship Id="rId9" Target="/xl/s.xml"/></Relationships>`,
      "xl/s.xml": `<row r="1"><c r="A1"><v>7</v></c></row>`,
    });
    expect(readFirstSheet(xlsx)).toEqual([["7"]]);
  });

  it("共有の文字のふりがなは読まない", () => {
    const xlsx = makeZip({
      "xl/workbook.xml": `<workbook><sheets><sheet r:id="rId1"/></sheets></workbook>`,
      "xl/_rels/workbook.xml.rels": `<Relationships><Relationship Id="rId1" Target="s.xml"/></Relationships>`,
      "xl/sharedStrings.xml": `<sst><si><r><t>食品</t></r><r><t xml:space="preserve">名</t></r><rPh sb="0" eb="2"><t>ショクヒンメイ</t></rPh><phoneticPr fontId="1"/></si></sst>`,
      "xl/s.xml": `<row r="1"><c r="A1" t="s"><v>0</v></c></row>`,
    });
    expect(readFirstSheet(xlsx)).toEqual([["食品名"]]);
  });

  it("要るファイルやシートがないことを知らせる", () => {
    expect(() => readFirstSheet(makeZip({ "a.txt": "a" }))).toThrow("xl/workbook.xml がない");
    expect(() =>
      readFirstSheet(makeZip({ "xl/workbook.xml": "<workbook><sheets/></workbook>" })),
    ).toThrow("エクセルにシートがない");
    expect(() =>
      readFirstSheet(
        makeZip({
          "xl/workbook.xml": `<sheet r:id="rId1"/>`,
          "xl/_rels/workbook.xml.rels": `<Relationships><Relationship Id="rId2" Target="x.xml"/></Relationships>`,
        }),
      ),
    ).toThrow("シート rId1 の場所がない");
  });
});
