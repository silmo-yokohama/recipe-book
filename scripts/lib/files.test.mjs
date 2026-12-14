// 仕様: docs/README.md#コードと文書の行き来
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, symlinkSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { listFiles } from "./files.mjs";
import { setupTempRoot } from "./temp-root.mjs";

describe("listFiles", () => {
  const { root, at, write } = setupTempRoot("files-");

  describe("git の外", () => {
    it("どの深さでも .git と node_modules を見ず、ファイルでないものは外し、名前の順に並べる", () => {
      write("b.md", "");
      write("a/c.md", "");
      write(".git/config", "");
      write("node_modules/x.md", "");
      write("sub/node_modules/y.md", "");
      symlinkSync(at("b.md"), at("link.md"));
      expect(listFiles(root())).toEqual(["a/c.md", "b.md"]);
    });
  });

  describe("git の中", () => {
    const init = () => spawnSync("git", ["init", "-q", root()]);

    it(".gitignore にあるファイルは見ず、まだ足していないファイルは見る", () => {
      init();
      write(".gitignore", "/build\n.vercel\n");
      write("build/notes.md", "");
      write(".vercel/output/x.js", "");
      write("docs/new.md", "");
      expect(listFiles(root())).toEqual([".gitignore", "docs/new.md"]);
    });

    it("git に足したあとで消したファイルは見ない", () => {
      init();
      mkdirSync(at("docs"));
      write("docs/a.md", "# A");
      write("docs/b.md", "[a](a.md)");
      spawnSync("git", ["-C", root(), "add", "."]);
      rmSync(at("docs/a.md"));
      expect(listFiles(root())).toEqual(["docs/b.md"]);
    });
  });
});
