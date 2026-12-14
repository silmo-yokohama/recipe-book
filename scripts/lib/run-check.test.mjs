// 仕様: docs/README.md#コードと文書の行き来
import { pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { reportProblems, runCheck } from "./run-check.mjs";

const collect = () => {
  const lines = { log: [], error: [] };
  return {
    lines,
    output: { log: (text) => lines.log.push(text), error: (text) => lines.error.push(text) },
  };
};

describe("reportProblems", () => {
  it("問題がなければ 0 を返し、ないことを出す", () => {
    const { lines, output } = collect();
    expect(reportProblems([], "決定記録", output)).toBe(0);
    expect(lines).toEqual({ log: ["決定記録に問題はありません。"], error: [] });
  });

  it("問題があれば 1 を返し、件数と一覧を出す", () => {
    const { lines, output } = collect();
    expect(reportProblems(["a.md:1 x", "b.md:2 y"], "文書のつながり", output)).toBe(1);
    expect(lines).toEqual({
      log: [],
      error: ["文書のつながりに 2 件の問題があります。", "- a.md:1 x", "- b.md:2 y"],
    });
  });
});

describe("runCheck", () => {
  const script = "/repo/scripts/check-x.mjs";
  const scriptUrl = pathToFileURL(script).href;
  afterEach(() => {
    process.exitCode = undefined;
  });

  it("直接動かされていなければ、検査を呼ばない", () => {
    const roots = [];
    runCheck(scriptUrl, (root) => (roots.push(root), []), "x", ["node", "/other.mjs"]);
    expect(roots).toEqual([]);
    expect(process.exitCode).toBeUndefined();
  });

  it("根は引数で受け、なければスクリプトの 1 つ上にし、終了コードを決める", () => {
    const roots = [];
    const check = (root) => (roots.push(root), root === "/repo" ? [] : ["問題"]);
    runCheck(scriptUrl, check, "x", ["node", script]);
    expect(process.exitCode).toBe(0);
    runCheck(scriptUrl, check, "x", ["node", script, "/elsewhere"]);
    expect(process.exitCode).toBe(1);
    expect(roots).toEqual(["/repo", "/elsewhere"]);
  });
});
