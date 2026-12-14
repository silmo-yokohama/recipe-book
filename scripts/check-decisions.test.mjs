// 仕様: docs/decisions/README.md#決まり
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkDecisions, indexRowsOf, parseFrontMatter, statusLabel } from "./check-decisions.mjs";
import { setupTempRoot } from "./lib/temp-root.mjs";

/** 決定記録の中身を作る */
const record = (number, title, frontMatter) =>
  `---\n${frontMatter}\n---\n\n# ${number}. ${title}\n`;

const { root, write } = setupTempRoot("decisions-");

describe("parseFrontMatter", () => {
  it("項目を読み、# から後ろの注釈、注釈だけの行、空行は読まない", () => {
    const parsed = parseFrontMatter(
      '---\n# 注釈だけの行\nstatus: 一部変更 # 注釈\n\nchanged_by: ["0014", "0017"]\ndate: 2026-12-13\n---\n\n# 本文\n',
    );
    expect(parsed).toEqual({
      data: { status: "一部変更", changed_by: ["0014", "0017"], date: "2026-12-13" },
      body: "\n# 本文\n",
    });
  });

  it("前に空白のない # は、注釈ではなく値として残す", () => {
    expect(parseFrontMatter("---\ndate: 2026-12-13#x\n---\n")).toEqual({
      data: { date: "2026-12-13#x" },
      body: "",
    });
  });

  it("Prettier が複数行に折った changed_by も読む", () => {
    const folded = parseFrontMatter(
      '---\nstatus: 一部変更\nchanged_by:\n  [\n    "0014",\n    "0017",\n  ]\ndate: 2026-12-13\n---\n',
    );
    expect(folded).toEqual({
      data: { status: "一部変更", changed_by: ["0014", "0017"], date: "2026-12-13" },
      body: "",
    });
    const commented = parseFrontMatter('---\nchanged_by:\n  [\n    "0014", # 注釈\n  ]\n---\n');
    expect(commented).toEqual({ data: { changed_by: ["0014"] }, body: "" });
    const opened = parseFrontMatter('---\nchanged_by: ["0014",\n  "0017"]\n---\n');
    expect(opened).toEqual({ data: { changed_by: ["0014", "0017"] }, body: "" });
  });

  it("フロントマターがない、読めない行、知らない項目、重なった項目、配列でない changed_by を知らせる", () => {
    expect(parseFrontMatter("# 題\n")).toEqual({
      error: "先頭にフロントマター（--- で囲んだ行）がありません",
    });
    expect(parseFrontMatter("---\n- 状態: 決定\n---\n")).toEqual({
      error: "フロントマターの行が読めません: - 状態: 決定",
    });
    expect(parseFrontMatter("---\ncategory: spec\n---\n")).toEqual({
      error: "フロントマターに知らない項目があります: category",
    });
    expect(parseFrontMatter("---\nstatus: 決定\nstatus: 決定\n---\n")).toEqual({
      error: "フロントマターの status が 2 回あります",
    });
    expect(parseFrontMatter("---\nchanged_by: 0014\n---\n")).toEqual({
      error: 'changed_by は ["0014"] のような配列で書きます: 0014',
    });
    expect(parseFrontMatter('---\nchanged_by: ["0014",\n---\n')).toEqual({
      error: 'changed_by は ["0014"] のような配列で書きます: ["0014",',
    });
  });
});

describe("statusLabel", () => {
  it("変えた記録があれば番号を「、」でつないで括弧に入れる", () => {
    expect(statusLabel("決定", undefined)).toBe("決定");
    expect(statusLabel("一部変更", ["0014", "0017"])).toBe("一部変更（0014、0017）");
    expect(statusLabel("置き換え", [])).toBe("置き換え");
  });
});

describe("indexRowsOf", () => {
  it("表の行を、直前の分類の見出しと一緒に読む", () => {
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
  it("置き場所、フロントマター、一覧がそろっていれば問題はない", () => {
    write(
      "docs/decisions/spec/0001-first.md",
      record("0001", "最初", 'status: 一部変更\nchanged_by: ["0002"]\ndate: 2026-12-13'),
    );
    write(
      "docs/decisions/tech/0002-second.md",
      record("0002", "次", "status: 決定\ndate: 2026-12-14"),
    );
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
    write("docs/decisions/0001-top.md", record("0001", "直下", "status: 決定\ndate: 2026-12-13"));
    write(
      "docs/decisions/misc/0002-x.md",
      record("0002", "知らない分類", "status: 決定\ndate: 2026-12-13"),
    );
    write(
      "docs/decisions/spec/deep/0003-x.md",
      record("0003", "深い", "status: 決定\ndate: 2026-12-13"),
    );
    write("docs/decisions/spec/4-Bad.md", record("0004", "名前", "status: 決定\ndate: 2026-12-13"));
    write("docs/decisions/spec/0005-a.md", record("0005", "A", "status: 決定\ndate: 2026-12-13"));
    write("docs/decisions/tech/0005-b.md", record("0005", "B", "status: 決定\ndate: 2026-12-13"));
    write("docs/decisions/tech/0006-c.md", "# 0006. フロントマターなし\n");
    write("docs/decisions/tech/0006-d.md", record("0006", "D", "status: 決定\ndate: 2026-12-13"));
    write(
      "docs/decisions/tech/0004-e.md",
      record("0004", "E", 'status: 一部変更\nchanged_by: ["0006"]\ndate: 2026-12-13'),
    );
    write(
      "docs/decisions/README.md",
      "### 仕様（`spec/`）\n| [0005](spec/0005-a.md) | A | 決定 | x |\n" +
        "### 技術（`tech/`）\n| [0006](tech/0006-c.md) | 読めない | 決定 | y |\n" +
        "| [0004](tech/0004-e.md) | E | 一部変更（0006） | z |\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/0001-top.md 決定記録は分類のディレクトリ（spec、tech、ops、process、review）に置きます",
      "docs/decisions/misc/0002-x.md 知らない分類のディレクトリです（spec、tech、ops、process、review のどれか）",
      "docs/decisions/spec/4-Bad.md ファイル名は「4 けたの番号-英小文字とハイフン.md」にします",
      "docs/decisions/spec/deep/0003-x.md 決定記録は分類のディレクトリ（spec、tech、ops、process、review）に置きます",
      "docs/decisions/tech/0005-b.md 番号 0005 が docs/decisions/spec/0005-a.md と重なっています",
      "docs/decisions/tech/0006-c.md:1 先頭にフロントマター（--- で囲んだ行）がありません",
      "docs/decisions/tech/0006-d.md 番号 0006 が docs/decisions/tech/0006-c.md と重なっています",
    ]);
  });

  it("status、date、changed_by、見出しの誤りを見つける", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", "status: 保留\ndate: 2026-13-01"));
    write(
      "docs/decisions/spec/0002-b.md",
      record("0002", "B", 'status: 決定\nchanged_by: ["0003"]\ndate: 2026-12'),
    );
    write(
      "docs/decisions/spec/0003-c.md",
      record("0003", "C", "status: 一部変更\ndate: 2026-02-30"),
    );
    write(
      "docs/decisions/spec/0004-d.md",
      record("0004", "D", 'status: 置き換え\nchanged_by: ["4"]\ndate: 2026-12-13'),
    );
    write(
      "docs/decisions/spec/0005-e.md",
      record("0005", "E", "status: 置き換え\nchanged_by: []\ndate: 2026-12-13"),
    );
    write(
      "docs/decisions/spec/0006-f.md",
      record("0006", "F", 'status: 一部変更\nchanged_by: ["0001", "0009"]\ndate: 2026-12-13'),
    );
    write("docs/decisions/spec/0007-g.md", record("0008", "番号違い", "status: 決定"));
    write(
      "docs/decisions/spec/0008-h.md",
      record("0008", "自分", 'status: 一部変更\nchanged_by: ["0008"]\ndate: 2026-12-13'),
    );
    write("docs/decisions/spec/0010-j.md", "---\ndate: 2026-12-13\n---\n\n本文だけ\n");
    write(
      "docs/decisions/spec/0011-k.md",
      record("0011", "K", "status: 置き換え\ndate: 2026-12-13"),
    );
    write(
      "docs/decisions/spec/0012-l.md",
      record("0012", "L", 'status: 一部変更\nchanged_by: ["0013", "0013"]\ndate: 2026-12-13'),
    );
    write(
      "docs/decisions/spec/0013-m.md",
      "---\nstatus: 決定\ndate: 2026-12-13\n---\n\n# はじめに\n\n# 0013. M\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/spec/0001-a.md:1 status は 決定、一部変更、置き換え のどれかにします",
      "docs/decisions/spec/0001-a.md:1 date は 2026-12-14 のような実在する日付にします",
      "docs/decisions/spec/0002-b.md:1 date は 2026-12-14 のような実在する日付にします",
      "docs/decisions/spec/0002-b.md:1 status が 決定 のときは changed_by を書きません",
      "docs/decisions/spec/0003-c.md:1 date は 2026-12-14 のような実在する日付にします",
      "docs/decisions/spec/0003-c.md:1 status が 一部変更 のときは changed_by に変えた記録の番号を書きます",
      'docs/decisions/spec/0004-d.md:1 changed_by は ["0014"] のような、4 けたの番号の文字の配列にします',
      'docs/decisions/spec/0005-e.md:1 changed_by は ["0014"] のような、4 けたの番号の文字の配列にします',
      "docs/decisions/spec/0007-g.md:1 date は 2026-12-14 のような実在する日付にします",
      "docs/decisions/spec/0007-g.md 最初の見出しは「# 0007. 題」にします",
      "docs/decisions/spec/0010-j.md:1 status は 決定、一部変更、置き換え のどれかにします",
      "docs/decisions/spec/0010-j.md 最初の見出しは「# 0010. 題」にします",
      "docs/decisions/spec/0011-k.md:1 status が 置き換え のときは changed_by に変えた記録の番号を書きます",
      "docs/decisions/spec/0012-l.md:1 changed_by に同じ番号が重なっています",
      "docs/decisions/spec/0013-m.md 最初の見出しは「# 0013. 題」にします",
      "docs/decisions/spec/0006-f.md:1 changed_by には、この記録より後の番号を書きます（0001）",
      "docs/decisions/spec/0006-f.md:1 changed_by の 0009 の記録がありません",
      "docs/decisions/spec/0008-h.md:1 changed_by には、この記録より後の番号を書きます（0008）",
      "docs/decisions/README.md 決定記録の一覧がありません",
    ]);
  });

  it("一覧の載せ忘れ、ない記録、重なり、リンク、分類、題、状態の食い違いを見つける", () => {
    write(
      "docs/decisions/spec/0001-a.md",
      record("0001", "A", 'status: 一部変更\nchanged_by: ["0002"]\ndate: 2026-12-13'),
    );
    write("docs/decisions/tech/0002-b.md", record("0002", "B", "status: 決定\ndate: 2026-12-13"));
    write("docs/decisions/tech/0003-c.md", record("0003", "C", "status: 決定\ndate: 2026-12-13"));
    write(
      "docs/decisions/README.md",
      [
        "# 決定記録",
        "### 仕様（`spec/`）",
        "| [0001](spec/0001-old.md) | 古い題 | 一部変更 | x |",
        "| [0001](spec/0001-a.md) | A | 一部変更（0002） | x |",
        "| [0002](tech/0002-b.md) | B | 決定 | y |",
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
      "docs/decisions/README.md:7 0009 の記録がありません",
      "docs/decisions/tech/0003-c.md 0003 が一覧にありません",
    ]);
  });

  it("記録の側で誤っている題と状態は、一覧の側で比べない", () => {
    write(
      "docs/decisions/spec/0001-a.md",
      record("0001", "A", 'status: 一部変更\nchanged_by: ["0002", "0002"]\ndate: 2026-12-13'),
    );
    write(
      "docs/decisions/spec/0002-b.md",
      "---\nstatus: 決定\ndate: 2026-12-13\n---\n\n本文だけ\n",
    );
    write("docs/decisions/spec/0003-c.md", record("0003", "C", "status: 保留\ndate: 2026-12-13"));
    write(
      "docs/decisions/spec/0004-d.md",
      record("0004", "D", 'status: 決定\nchanged_by: ["0005"]\ndate: 2026-12-13'),
    );
    write("docs/decisions/spec/0005-e.md", record("0005", "E", "status: 決定\ndate: 2026-12-13"));
    write(
      "docs/decisions/README.md",
      "### 仕様（`spec/`）\n| [0001](spec/0001-a.md) | A | 一部変更（0002） | x |\n" +
        "| [0002](spec/0002-b.md) | B | 決定 | y |\n" +
        "| [0003](spec/0003-c.md) | C | 決定 | z |\n" +
        "| [0004](spec/0004-d.md) | D | 決定 | w |\n" +
        "| [0005](spec/0005-e.md) | E | 決定 | v |\n",
    );
    expect(checkDecisions(root())).toEqual([
      "docs/decisions/spec/0001-a.md:1 changed_by に同じ番号が重なっています",
      "docs/decisions/spec/0002-b.md 最初の見出しは「# 0002. 題」にします",
      "docs/decisions/spec/0003-c.md:1 status は 決定、一部変更、置き換え のどれかにします",
      "docs/decisions/spec/0004-d.md:1 status が 決定 のときは changed_by を書きません",
    ]);
  });
});

describe("コマンドとして動かしたとき", () => {
  const script = fileURLToPath(new URL("./check-decisions.mjs", import.meta.url));

  it("問題があれば終了コード 1 で一覧を出し、なければ 0 で終わる", () => {
    write("docs/decisions/spec/0001-a.md", record("0001", "A", "status: 決定\ndate: 2026-12-13"));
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
