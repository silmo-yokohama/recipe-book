// 仕様: docs/specs/data.md#食品成分表
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runCli } from "./cli.mjs";

const SCRIPT = "/repo/scripts/food-table/x.mjs";
const url = pathToFileURL(SCRIPT).href;
const output = () => ({ log: vi.fn(), error: vi.fn() });

describe("runCli", () => {
  afterEach(() => {
    process.exitCode = undefined;
  });

  it("直接動かされたときだけ、引数を渡して動かす", () => {
    const main = vi.fn();
    const out = output();
    runCli(url, main, ["node", "/other.mjs", "a"], out);
    expect(main.mock.calls).toEqual([]);
    runCli(url, main, ["node", SCRIPT, "a", "b"], out);
    expect(main.mock.calls).toEqual([[["a", "b"], out]]);
    expect(process.exitCode).toBeUndefined();
  });

  it("失敗を出し、終了コードを 1 にする", () => {
    const out = output();
    runCli(
      url,
      () => {
        throw new Error("だめ");
      },
      ["node", SCRIPT],
      out,
    );
    runCli(
      url,
      () => {
        throw "文字";
      },
      ["node", SCRIPT],
      out,
    );
    expect(out.error.mock.calls).toEqual([["だめ"], ["文字"]]);
    expect(process.exitCode).toBe(1);
  });
});
