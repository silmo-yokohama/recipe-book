// 仕様: docs/README.md#コードと文書の行き来
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { anchorsOf, checkRepository, linksOf, slugify, specRefsOf } from "./check-doc-links.mjs";

describe("slugify", () => {
  it("GitHub と同じく、英字を小文字にし、空白を - にする", () => {
    expect(slugify("Routines の設定")).toBe("routines-の設定");
    expect(slugify("同じことを 2 か所に書かない")).toBe("同じことを-2-か所に書かない");
  });

  it("記号を落とし、コードの印とリンクの書き方を外す", () => {
    expect(slugify("部品（npm パッケージ）を足すとき")).toBe("部品npm-パッケージを足すとき");
    expect(slugify("`ai-review` の印")).toBe("ai-review-の印");
    expect(slugify("[仕様](a.md)の決まり")).toBe("仕様の決まり");
  });

  it("_ と __ の強調は記号を外し、語の中の _ は残す", () => {
    expect(slugify("_強調_ の節")).toBe("強調-の節");
    expect(slugify("__太字__ と *斜体*")).toBe("太字-と-斜体");
    expect(slugify("snake_case_name の説明")).toBe("snake_case_name-の説明");
    expect(slugify("a _b_c_ d")).toBe("a-b_c-d");
  });

  it("インラインコードの中の _ は強調として外さない", () => {
    expect(slugify("`__init__` の説明")).toBe("__init__-の説明");
    expect(slugify("`_foo_` と _bar_")).toBe("_foo_-と-bar");
  });
});

describe("anchorsOf", () => {
  it("同じ見出しには -1、-2 を付け、コードブロックの中の # は見出しにしない", () => {
    const anchors = anchorsOf("# 題\n## 例\n## 例\n```\n# 見出しではない\n```\n");
    expect([...anchors]).toEqual(["題", "例", "例-1"]);
  });

  it("見出しのインラインコードは、記号だけ外して中身を残す", () => {
    expect([...anchorsOf("## `ai-review` の印")]).toEqual(["ai-review-の印"]);
  });
});

describe("linksOf", () => {
  it("外のリンクとコードの中のリンクは数えない", () => {
    const markdown = "[a](b.md#c) [x](https://example.com) `[y](z.md)`\n```\n[p](q.md)\n```";
    expect(linksOf(markdown)).toEqual([{ target: "b.md#c", line: 1 }]);
  });

  it("題の付いたリンク、<> で囲んだ先、参照の形の定義も拾う", () => {
    const markdown = [
      `[a](a.md "題") [b](b.md 'title') [c](<my file.md>)`,
      "[r][ref]",
      "[ref]: gone.md",
    ].join("\n");
    expect(linksOf(markdown)).toEqual([
      { target: "a.md", line: 1 },
      { target: "b.md", line: 1 },
      { target: "my file.md", line: 1 },
      { target: "gone.md", line: 3 },
    ]);
  });

  it("脚注の定義はリンクとして数えない", () => {
    expect(linksOf("本文[^1]\n\n[^1]: 出典の説明")).toEqual([]);
  });
});

describe("specRefsOf", () => {
  it("// と # の両方の書き方を拾う", () => {
    expect(specRefsOf("// 仕様: docs/a.md#b\nconst x = 1;\n# 仕様: docs/c.md")).toEqual([
      { target: "docs/a.md#b", line: 1 },
      { target: "docs/c.md", line: 3 },
    ]);
  });

  it("/* */ と JSX のコメント、-- と全角のコロンも拾い、閉じる記号は含めない", () => {
    const source = [
      "/* 仕様: docs/a.md*/",
      "{/* 仕様: docs/b.md */}",
      "-- 仕様：docs/c.md",
      'const s = "仕様: docs/d.md";',
    ].join("\n");
    expect(specRefsOf(source)).toEqual([
      { target: "docs/a.md", line: 1 },
      { target: "docs/b.md", line: 2 },
      { target: "docs/c.md", line: 3 },
    ]);
  });
});

describe("checkRepository", () => {
  let root;

  const write = (file, text) => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  };

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "doc-links-"));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("つながりが正しければ問題はない（名前の順で後ろの文書の節も）", () => {
    write(
      "docs/a.md",
      "# A\n## 節の名前\n[b](b.md) [自分](#節の名前) [フォルダ](./) [根から](/docs/b.md) [後ろ](z.md#後ろの節)",
    );
    write("docs/z.md", "# Z\n## 後ろの節");
    write("docs/b.md", "[a](a.md#節の名前)");
    write("src/x.ts", "// 仕様: docs/a.md#節の名前\n");
    expect(checkRepository(root)).toEqual([]);
  });

  it("ないファイル、ない節、ない仕様の行、archive の外の問題を見つける", () => {
    write("docs/a.md", "# A\n[b](b.md)\n[節](#ない節)");
    write("docs/archive/old.md", "[消えた](gone.md)");
    write("docs/archive/muse/deep.md", "[深い階層も見ない](gone.md)");
    write("docs/archive-old/x.md", "[頭だけ同じなら見る](gone.md)");
    write("docs/specs/out/deep.md", "[深い場所](gone.md)");
    write("src/x.ts", "// 仕様: docs/a.md#ない節\n");
    write("vitest.config.mts", "// 仕様: docs/gone.md\n");
    expect(checkRepository(root)).toEqual([
      "docs/a.md:2 指す先がない: b.md",
      "docs/a.md:3 節がない: #ない節",
      "docs/archive-old/x.md:1 指す先がない: gone.md",
      "docs/specs/out/deep.md:1 指す先がない: gone.md",
      "src/x.ts:1 仕様: の節がない: docs/a.md#ない節",
      "vitest.config.mts:1 仕様: の指す先がない: docs/gone.md",
    ]);
  });

  it("リポジトリの外を指すリンク、Markdown 以外への節、空の節、%エンコードと読めない % を扱う", () => {
    write(
      "docs/a.md",
      "# 節 名\n[外](../../x.md)\n[コード](../src/x.ts#L1)\n[空](b.md#)\n[エンコード](#%E7%AF%80-%E5%90%8D)\n[壊れた](a%ZZ.md)",
    );
    write("docs/b.md", "# B");
    write("src/x.ts", "/* 仕様: docs/a.md#節-名 */\n");
    expect(checkRepository(root)).toEqual([
      "docs/a.md:2 リポジトリの外を指している: ../../x.md",
      "docs/a.md:3 Markdown 以外に節を指定している: ../src/x.ts#L1",
      "docs/a.md:6 指す先がない: a%ZZ.md",
    ]);
  });
});

describe("git の中で動かしたとき", () => {
  let root;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "doc-links-"));
    spawnSync("git", ["init", "-q", root]);
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it(".gitignore にあるファイルは見ず、まだ足していないファイルは見る", () => {
    const write = (file, text) => {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), text);
    };
    write(".gitignore", "/build\n.vercel\n");
    write("build/notes.md", "[壊れた](gone.md)");
    write(".vercel/output/x.js", "// 仕様: docs/old.md\n");
    write("docs/archive/old.md", "[消えた](gone.md)");
    write("docs/new.md", "[まだ足していない](gone.md)");
    expect(checkRepository(root)).toEqual(["docs/new.md:1 指す先がない: gone.md"]);
  });

  it("git に足したあとで消したファイルは見ない", () => {
    mkdirSync(path.join(root, "docs"));
    writeFileSync(path.join(root, "docs/a.md"), "# A");
    writeFileSync(path.join(root, "docs/b.md"), "[a](a.md)");
    spawnSync("git", ["-C", root, "add", "."]);
    rmSync(path.join(root, "docs/a.md"));
    expect(checkRepository(root)).toEqual(["docs/b.md:1 指す先がない: a.md"]);
  });
});

describe("コマンドとして動かしたとき", () => {
  const script = fileURLToPath(new URL("./check-doc-links.mjs", import.meta.url));
  let root;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "doc-links-"));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it("問題があれば終了コード 1 で一覧を出し、なければ 0 で終わる", () => {
    writeFileSync(path.join(root, "a.md"), "[b](b.md)");
    const failed = spawnSync(process.execPath, [script, root], { encoding: "utf8" });
    expect(failed.status).toBe(1);
    expect(failed.stderr).toContain("- a.md:1 指す先がない: b.md");

    writeFileSync(path.join(root, "b.md"), "# B");
    const passed = spawnSync(process.execPath, [script, root], { encoding: "utf8" });
    expect(passed.status).toBe(0);
    expect(passed.stdout).toContain("問題はありません");
  });
});
