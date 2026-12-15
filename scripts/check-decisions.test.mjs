// 仕様: docs/decisions/README.md#決まり
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  changedByOf,
  changesOf,
  checkDecisions,
  indexRowsOf,
  parseFrontMatter,
} from "./check-decisions.mjs";
import { setupTempRoot } from "./lib/temp-root.mjs";

/** 決定記録の中身を作る */
const record = (number, title, frontMatter) =>
  `---\n${frontMatter}\n---\n\n# ${number}. ${title}\n`;
/** よく使う先頭。状態と変えた記録を渡す */
const head = (status, changes = "なし", date = "2026-12-13") =>
  `状態: ${status}\n日付: ${date}\n変えた記録: ${changes}`;

const { root, write } = setupTempRoot("decisions-");

describe("parseFrontMatter", () => {
  it("項目を読み、前後の空白と空行は読まない", () => {
    const parsed = parseFrontMatter(
      "---\n状態: 一部変更（0014、0017）\n\n日付:  2026-12-13 \n変えた記録: 0003, 0007\n---\n\n# 本文\n",
    );
    expect(parsed).toEqual({
      data: { 状態: "一部変更（0014、0017）", 日付: "2026-12-13", 変えた記録: "0003, 0007" },
      body: "\n# 本文\n",
    });
  });

  it("フロントマターがない、読めない行、知らない項目、重なった項目を知らせる", () => {
    expect(parseFrontMatter("# 題\n")).toEqual({
      error: "先頭にフロントマター（--- で囲んだ行）がありません",
    });
    expect(parseFrontMatter("---\n状態 決定\n---\n")).toEqual({
      error: "フロントマターの行が読めません: 状態 決定",
    });
    expect(parseFrontMatter("---\nstatus: 決定\n---\n")).toEqual({
      error: "フロントマターに知らない項目があります: status",
    });
    expect(parseFrontMatter("---\n状態: 決定\n状態: 決定\n---\n")).toEqual({
      error: "フロントマターの 状態 が 2 回あります",
    });
  });
});

describe("changedByOf", () => {
  it("状態から、この記録を変えた記録の番号を読み、形が違えば null を返す", () => {
    expect(changedByOf("決定")).toEqual([]);
    expect(changedByOf("一部変更（0014）")).toEqual(["0014"]);
    expect(changedByOf("置き換え（0014、0017）")).toEqual(["0014", "0017"]);
    for (const bad of [
      "保留",
      "一部変更",
      "一部変更（）",
      "一部変更(0014)",
      "決定（0014）",
      "置き換え（0014,0017）",
    ]) {
      expect(changedByOf(bad)).toBe(null);
    }
  });
});

describe("changesOf", () => {
  it("変えた記録の番号をカンマで分けて読み、形が違えば null を返す", () => {
    expect(changesOf("なし")).toEqual([]);
    expect(changesOf("0003")).toEqual(["0003"]);
    expect(changesOf("0003, 0007,0011")).toEqual(["0003", "0007", "0011"]);
    for (const bad of ["", "0003、0007", "3", "0003,", '["0003"]']) {
      expect(changesOf(bad)).toBe(null);
    }
  });
});

describe("indexRowsOf", () => {
  it("表の行を、直前の分野の見出しと一緒に読む", () => {
    const text = [
      "## 一覧",
      "### 仕様（`spec/`）",
      "| 番号 | 題 | 状態 | 今の形 |",
      "| --- | --- | --- | --- |",
      "| [0002](spec/0002-a.md) | 題 A | 決定 | x |",
      "## ほかの節",
      "| [0003](tech/0003-b.md) | 題 B | 一部変更（0004） | y |",
    ].join("\n");
    expect(indexRowsOf(text)).toEqual([
      {
        number: "0002",
        target: "spec/0002-a.md",
        title: "題 A",
        status: "決定",
        category: "spec",
        line: 5,
      },
      {
        number: "0003",
        target: "tech/0003-b.md",
        title: "題 B",
        status: "一部変更（0004）",
        category: null,
        line: 7,
      },
    ]);
  });
});

describe("checkDecisions", () => {
  it("置き場所、先頭、つながり、一覧がそろっていれば問題はない", () => {
    write("docs/decisions/spec/0001-first.md", record("0001", "最初", head("一部変更（0002）")));
    write("docs/decisions/tech/0002-second.md", record("0002", "次", head("決定", "0001")));
    write(
      "docs/decisions/README.md",
      [
        "## 一覧",
        "### 仕様（`spec/`）",
        "| 番号 | 題 | 状態 | 今の形 |",
        "| --- | --- | --- | --- |",
        "| [0001](spec/0001-first.md) | 最初 | 一部変更（0002） | x |",
        "### 技術（`tech/`）",
        "| [0002](tech/0002-second.md) | 次 | 決定 | y |",
      ].join("\n"),
    );
    expect(checkDecisions(root())).toEqual([]);
  });

  it("記録がなく一覧もなければ問題はない", () => {
    write("docs/other.md", "# 別の文書");
    expect(checkDecisions(root())).toEqual([]);
  });

  it("置き場所とファイル名の誤り、番号の重なり、読めないフロントマターを見つける", () => {
    write("docs/decisions/0001-top.md", record("0001", "直下", head("決定")));
    write("docs/decisions/misc/0002-x.md", record("0002", "知らない分野", head("決定")));
    write("docs/decisions/spec/deep/0003-x.md", record("0003", "深い", head("決定")));
    write("docs/decisions/spec/4-Bad.md", record("0004", "名前", head("決定")));
    write("docs/decisions/spec/0005-a.md", record("0005", "A", head("決定")));
    write("docs/decisions/tech/0005-b.md", record("0005", "B", head("決定")));
    write("docs/decisions/tech/0006-c.md", "# 0006. フロントマターなし\n");
    write("docs/decisions/tech/0006-d.md", record("0006", "D", head("決定")));
    write("docs/decisions/tech/0004-e.md", record("0004", "E", head("一部変更（0006）")));
    write(
      "docs/decisions/README.md",
      "### 仕様（`spec/`）\n| [0005](spec/0005-a.md) | A | 決定 | x |\n" +
        "### 技術（`tech/`）\n| [0006](tech/0006-c.md) | 読めない | 決定 | y |\n" +
        "| [0004](tech/0004-e.md) | E | 一部変更（0006） | z |\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/0001-top.md 決定記録は分野のフォルダ（spec、tech、ops、process、review）に置きます",
      "docs/decisions/misc/0002-x.md 知らない分野のフォルダです（spec、tech、ops、process、review のどれか）",
      "docs/decisions/spec/4-Bad.md ファイル名は「4 けたの番号-英小文字とハイフン.md」にします",
      "docs/decisions/spec/deep/0003-x.md 決定記録は分野のフォルダ（spec、tech、ops、process、review）に置きます",
      "docs/decisions/tech/0005-b.md 番号 0005 が docs/decisions/spec/0005-a.md と重なっています",
      "docs/decisions/tech/0006-c.md:1 先頭にフロントマター（--- で囲んだ行）がありません",
      "docs/decisions/tech/0006-d.md 番号 0006 が docs/decisions/tech/0006-c.md と重なっています",
    ]);
  });

  it("項目の抜け、状態、日付、変えた記録、見出しの誤りを見つける", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", head("保留", "なし", "2026-13-01")));
    write("docs/decisions/spec/0002-b.md", record("0002", "B", head("決定", "0001,", "2026-12")));
    write("docs/decisions/spec/0003-c.md", record("0003", "C", "日付: 2026-02-30"));
    write("docs/decisions/spec/0004-d.md", record("0004", "D", head("置き換え（0005、0005）")));
    write("docs/decisions/spec/0005-e.md", record("0005", "E", head("決定", "0007, 0002, 0002")));
    write("docs/decisions/spec/0006-f.md", record("0007", "番号違い", head("一部変更（0006）")));
    write("docs/decisions/spec/0008-h.md", "---\n" + head("決定") + "\n---\n\n本文だけ\n");
    write(
      "docs/decisions/spec/0009-i.md",
      "---\n" + head("決定") + "\n---\n\n# はじめに\n\n# 0009. I\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/spec/0001-a.md:1 日付 は 2026-12-14 のような実在する日付にします",
      "docs/decisions/spec/0001-a.md:1 状態 は 決定、一部変更（0014）、置き換え（0014、0017） のどれかの形にします",
      "docs/decisions/spec/0002-b.md:1 日付 は 2026-12-14 のような実在する日付にします",
      "docs/decisions/spec/0002-b.md:1 変えた記録 は なし か、0003, 0007 のように「,」で区切った 4 けたの番号にします",
      "docs/decisions/spec/0003-c.md:1 フロントマターに 状態 がありません",
      "docs/decisions/spec/0003-c.md:1 フロントマターに 変えた記録 がありません",
      "docs/decisions/spec/0003-c.md:1 日付 は 2026-12-14 のような実在する日付にします",
      "docs/decisions/spec/0004-d.md:1 状態 に同じ番号が重なっています",
      "docs/decisions/spec/0005-e.md:1 変えた記録 に同じ番号が重なっています",
      "docs/decisions/spec/0005-e.md:1 変えた記録 には、この記録より前の番号を書きます（0007）",
      "docs/decisions/spec/0006-f.md:1 状態 には、この記録より後の番号を書きます（0006）",
      "docs/decisions/spec/0006-f.md 最初の見出しは「# 0006. 題」にします",
      "docs/decisions/spec/0008-h.md 最初の見出しは「# 0008. 題」にします",
      "docs/decisions/spec/0009-i.md 最初の見出しは「# 0009. 題」にします",
      "docs/decisions/README.md 決定記録の一覧がありません",
    ]);
  });

  it("日付だけの抜けは 1 件だけ知らせ、空の値はそれぞれの形の誤りとして知らせる", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", "状態: 決定\n変えた記録: なし"));
    write("docs/decisions/spec/0002-b.md", record("0002", "B", "状態:\n日付:\n変えた記録:"));
    write(
      "docs/decisions/README.md",
      "### 仕様（`spec/`）\n| [0001](spec/0001-a.md) | A | 決定 | x |\n" +
        "| [0002](spec/0002-b.md) | B | 決定 | y |\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/spec/0001-a.md:1 フロントマターに 日付 がありません",
      "docs/decisions/spec/0002-b.md:1 日付 は 2026-12-14 のような実在する日付にします",
      "docs/decisions/spec/0002-b.md:1 状態 は 決定、一部変更（0014）、置き換え（0014、0017） のどれかの形にします",
      "docs/decisions/spec/0002-b.md:1 変えた記録 は なし か、0003, 0007 のように「,」で区切った 4 けたの番号にします",
    ]);
  });

  it("状態に前の番号を、変えた記録に自分の番号を書いたときを見つける", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", head("決定")));
    write("docs/decisions/spec/0010-j.md", record("0010", "J", head("一部変更（0001）", "0010")));
    write(
      "docs/decisions/README.md",
      "### 仕様（`spec/`）\n| [0001](spec/0001-a.md) | A | 決定 | x |\n" +
        "| [0010](spec/0010-j.md) | J | 一部変更（0001） | y |\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/spec/0010-j.md:1 状態 には、この記録より後の番号を書きます（0001）",
      "docs/decisions/spec/0010-j.md:1 変えた記録 には、この記録より前の番号を書きます（0010）",
    ]);
  });

  it("向こうの項目の形が誤っていれば、つながりの食い違いは重ねて知らせない", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", head("一部変更（0002）")));
    write("docs/decisions/spec/0002-b.md", record("0002", "B", head("決定", "0001,")));
    write(
      "docs/decisions/README.md",
      "### 仕様（`spec/`）\n| [0001](spec/0001-a.md) | A | 一部変更（0002） | x |\n" +
        "| [0002](spec/0002-b.md) | B | 決定 | y |\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/spec/0002-b.md:1 変えた記録 は なし か、0003, 0007 のように「,」で区切った 4 けたの番号にします",
    ]);
  });

  it("ない記録を指す状態と変えた記録、片側だけのつながりを見つける", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", head("一部変更（0002、0009）")));
    write("docs/decisions/spec/0002-b.md", record("0002", "B", head("決定")));
    write("docs/decisions/spec/0003-c.md", record("0003", "C", head("決定")));
    write("docs/decisions/spec/0005-d.md", record("0005", "D", head("決定", "0003, 0004")));
    write(
      "docs/decisions/README.md",
      "### 仕様（`spec/`）\n| [0001](spec/0001-a.md) | A | 一部変更（0002、0009） | x |\n" +
        "| [0002](spec/0002-b.md) | B | 決定 | y |\n" +
        "| [0003](spec/0003-c.md) | C | 決定 | z |\n" +
        "| [0005](spec/0005-d.md) | D | 決定 | w |\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/spec/0002-b.md:1 変えた記録 を 0001 にします（0001 の 状態 が 0002 を指しています）",
      "docs/decisions/spec/0001-a.md:1 状態 の 0009 の記録がありません",
      "docs/decisions/spec/0003-c.md:1 状態 を 一部変更（0005） か 置き換え（0005） にします（0005 の 変えた記録 が 0003 を指しています）",
      "docs/decisions/spec/0005-d.md:1 変えた記録 の 0004 の記録がありません",
    ]);
  });

  it("番号がすでにある側には、足りない番号を書き足すよう知らせる", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", head("一部変更（0004）")));
    write("docs/decisions/spec/0002-b.md", record("0002", "B", head("一部変更（0004）")));
    write("docs/decisions/spec/0003-c.md", record("0003", "C", head("一部変更（0004）")));
    write("docs/decisions/spec/0004-d.md", record("0004", "D", head("決定", "0001")));
    write("docs/decisions/spec/0005-e.md", record("0005", "E", head("一部変更（0006）")));
    write("docs/decisions/spec/0006-f.md", record("0006", "F", head("決定", "0005")));
    write("docs/decisions/spec/0007-g.md", record("0007", "G", head("決定", "0005")));
    write("docs/decisions/spec/0008-h.md", record("0008", "H", head("決定", "0005")));
    write("docs/decisions/spec/0009-i.md", record("0009", "I", head("一部変更（0010）")));
    write("docs/decisions/spec/0010-j.md", record("0010", "J", head("決定", "0009")));
    write("docs/decisions/spec/0011-k.md", record("0011", "K", head("決定", "0009")));
    write(
      "docs/decisions/README.md",
      "### 仕様（`spec/`）\n| [0001](spec/0001-a.md) | A | 一部変更（0004） | x |\n" +
        "| [0002](spec/0002-b.md) | B | 一部変更（0004） | x |\n" +
        "| [0003](spec/0003-c.md) | C | 一部変更（0004） | x |\n" +
        "| [0004](spec/0004-d.md) | D | 決定 | x |\n" +
        "| [0005](spec/0005-e.md) | E | 一部変更（0006） | x |\n" +
        "| [0006](spec/0006-f.md) | F | 決定 | x |\n" +
        "| [0007](spec/0007-g.md) | G | 決定 | x |\n" +
        "| [0008](spec/0008-h.md) | H | 決定 | x |\n" +
        "| [0009](spec/0009-i.md) | I | 一部変更（0010） | x |\n" +
        "| [0010](spec/0010-j.md) | J | 決定 | x |\n" +
        "| [0011](spec/0011-k.md) | K | 決定 | x |\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/spec/0004-d.md:1 変えた記録 に 0002, 0003 を書きます（0002、0003 の 状態 が 0004 を指しています）",
      "docs/decisions/spec/0005-e.md:1 状態 に 0007、0008 を書きます（0007、0008 の 変えた記録 が 0005 を指しています）",
      "docs/decisions/spec/0009-i.md:1 状態 に 0011 を書きます（0011 の 変えた記録 が 0009 を指しています）",
    ]);
  });

  it("分野をまたいでまとめた番号は、小さい順に並べて知らせる", () => {
    write("docs/decisions/tech/0001-a.md", record("0001", "A", head("決定")));
    write("docs/decisions/spec/0002-b.md", record("0002", "B", head("決定", "0001")));
    write("docs/decisions/process/0004-d.md", record("0004", "D", head("決定", "0001")));
    write(
      "docs/decisions/README.md",
      "### 進め方（`process/`）\n| [0004](process/0004-d.md) | D | 決定 | x |\n" +
        "### 仕様（`spec/`）\n| [0002](spec/0002-b.md) | B | 決定 | x |\n" +
        "### 技術（`tech/`）\n| [0001](tech/0001-a.md) | A | 決定 | x |\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/tech/0001-a.md:1 状態 を 一部変更（0002、0004） か 置き換え（0002、0004） にします（0002、0004 の 変えた記録 が 0001 を指しています）",
    ]);
  });

  it("番号のない語の記録を 2 つの記録が指すときは、足りない番号をまとめて 1 件で知らせる", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", head("一部変更（0003）")));
    write("docs/decisions/spec/0002-b.md", record("0002", "B", head("置き換え（0003）")));
    write("docs/decisions/spec/0003-c.md", record("0003", "C", head("決定")));
    write("docs/decisions/spec/0004-d.md", record("0004", "D", head("決定")));
    write("docs/decisions/spec/0005-e.md", record("0005", "E", head("決定", "0004")));
    write("docs/decisions/spec/0006-f.md", record("0006", "F", head("決定", "0004")));
    write(
      "docs/decisions/README.md",
      "### 仕様（`spec/`）\n| [0001](spec/0001-a.md) | A | 一部変更（0003） | x |\n" +
        "| [0002](spec/0002-b.md) | B | 置き換え（0003） | y |\n" +
        "| [0003](spec/0003-c.md) | C | 決定 | z |\n" +
        "| [0004](spec/0004-d.md) | D | 決定 | w |\n" +
        "| [0005](spec/0005-e.md) | E | 決定 | v |\n" +
        "| [0006](spec/0006-f.md) | F | 決定 | u |\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/spec/0003-c.md:1 変えた記録 を 0001, 0002 にします（0001、0002 の 状態 が 0003 を指しています）",
      "docs/decisions/spec/0004-d.md:1 状態 を 一部変更（0005、0006） か 置き換え（0005、0006） にします（0005、0006 の 変えた記録 が 0004 を指しています）",
    ]);
  });

  it("一覧の載せ忘れ、ない記録、重なり、リンク、分野、題、状態の食い違いを見つける", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", head("一部変更（0002）")));
    write("docs/decisions/tech/0002-b.md", record("0002", "B", head("決定", "0001")));
    write("docs/decisions/tech/0003-c.md", record("0003", "C", head("決定")));
    write(
      "docs/decisions/README.md",
      [
        "# 決定記録",
        "### 仕様（`spec/`）",
        "| [0001](spec/0001-old.md) | 古い題 | 一部変更 | x |",
        "| [0001](spec/0001-a.md) | A | 一部変更（0002） | x |",
        "| [0002](tech/0002-b.md) | B | 一部変更（0003） | y |",
        "### 技術（`tech/`）",
        "| [0009](tech/0009-x.md) | X | 決定 | z |",
      ].join("\n"),
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/README.md:3 0001 のリンクは spec/0001-a.md にします",
      "docs/decisions/README.md:3 0001 の題を記録の見出しと同じにします（A）",
      "docs/decisions/README.md:3 0001 の状態をフロントマターと同じにします（一部変更（0002））",
      "docs/decisions/README.md:4 0001 が一覧に 2 回あります",
      "docs/decisions/README.md:5 0002 は「tech/」の見出しの表に置きます",
      "docs/decisions/README.md:5 0002 の状態をフロントマターと同じにします（決定）",
      "docs/decisions/README.md:7 0009 の記録がありません",
      "docs/decisions/tech/0003-c.md 0003 が一覧にありません",
    ]);
  });

  it("記録の側で誤っている題と状態は、一覧の側で比べない", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", head("一部変更（0002、0002）")));
    write("docs/decisions/spec/0002-b.md", "---\n" + head("決定") + "\n---\n\n本文だけ\n");
    write("docs/decisions/spec/0003-c.md", record("0003", "C", head("保留")));
    write(
      "docs/decisions/README.md",
      "### 仕様（`spec/`）\n| [0001](spec/0001-a.md) | A | 一部変更（0002） | x |\n" +
        "| [0002](spec/0002-b.md) | B | 決定 | y |\n" +
        "| [0003](spec/0003-c.md) | C | 決定 | z |\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/spec/0001-a.md:1 状態 に同じ番号が重なっています",
      "docs/decisions/spec/0002-b.md 最初の見出しは「# 0002. 題」にします",
      "docs/decisions/spec/0003-c.md:1 状態 は 決定、一部変更（0014）、置き換え（0014、0017） のどれかの形にします",
    ]);
  });
});

describe("コマンドとして動かしたとき", () => {
  const script = fileURLToPath(new URL("./check-decisions.mjs", import.meta.url));

  it("問題があれば終了コード 1 で一覧を出し、なければ 0 で終わる", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", head("決定")));
    const failed = spawnSync(process.execPath, [script, root()], { encoding: "utf8" });
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain("- docs/decisions/README.md 決定記録の一覧がありません");

    write(
      "docs/decisions/README.md",
      "### 仕様（`spec/`）\n| [0001](spec/0001-a.md) | A | 決定 | x |\n",
    );
    const passed = spawnSync(process.execPath, [script, root()], { encoding: "utf8" });
    expect(passed.status).toBe(0);
    expect(passed.stdout).toContain("決定記録に問題はありません。");
  });
});
