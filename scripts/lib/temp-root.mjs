// 仕様: docs/development/quality.md#テスト
// 検査のスクリプトのテストで使う、一時フォルダの準備。テストごとに作り、終わったら消す。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach } from "vitest";

/**
 * 呼んだ describe（またはファイル）の各テストの前に一時フォルダを作り、後に消す。
 * @param {string} prefix 一時フォルダの名前の頭
 */
export function setupTempRoot(prefix) {
  let root = "";
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), prefix));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));
  return {
    /** 今のテストの一時フォルダ */
    root: () => root,
    /** 一時フォルダの中の道筋 @param {string} file */
    at: (file) => path.join(root, file),
    /** フォルダを作ってからファイルを書く @param {string} file @param {string} text */
    write(file, text) {
      const target = path.join(root, file);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, text);
    },
  };
}
