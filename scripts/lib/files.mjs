// 仕様: docs/README.md#コードと文書の行き来
// 検査のスクリプトが見るファイルを集める。どのフォルダを見ないかは、呼ぶ側が決める。
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

/** git の外でたどるときに、どの深さでも見ないフォルダ。git の中では .gitignore が決める */
const IGNORED_NAMES_OUTSIDE_GIT = new Set([".git", "node_modules"]);

/**
 * リポジトリのファイルの一覧（根からの道筋、名前の順）。git の中では、git が管理するファイルとまだ足していないファイルを
 * .gitignore に従って集める。git の外（テストの一時フォルダなど）では、フォルダをたどる。
 * @param {string} root
 */
export function listFiles(root) {
  return (gitFiles(root) ?? walkFiles(root)).sort();
}

/** @param {string} root @returns {string[] | null} git の中でなければ null */
function gitFiles(root) {
  const result = spawnSync(
    "git",
    ["-C", root, "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
    { encoding: "utf8" },
  );
  if (result.status !== 0) return null;
  // 消したがまだコミットしていないファイルは --cached に残るので外す
  return result.stdout
    .split("\0")
    .filter((file) => file !== "" && existsSync(path.join(root, file)));
}

/** @param {string} root */
function walkFiles(root) {
  const result = [];
  const walk = (dir) => {
    for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = dir === "" ? entry.name : `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!IGNORED_NAMES_OUTSIDE_GIT.has(entry.name)) walk(rel);
      } else if (entry.isFile()) {
        result.push(rel);
      }
    }
  };
  walk("");
  return result;
}
