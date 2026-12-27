// 仕様: docs/specs/screens.md#ホーム画面に置いたとき
// 仕様: docs/specs/screens.md#ページの題とタブの絵
import { describe, expect, it } from "vitest";
import { themeColor } from "./theme";

const CSS = `
  --color-ink-soft: #4a3b2e;
  --color-ink: #2a1e16;
  --color-paper: #fff7e8;
  --color-category-main: var(--color-salmon);
`;

describe("themeColor", () => {
  it("名前の色の値を返す", () => {
    expect(themeColor(CSS, "paper")).toBe("#fff7e8");
  });

  it("名前の頭が同じ別の色を拾わない", () => {
    expect(themeColor(CSS, "ink")).toBe("#2a1e16");
  });

  it.each([
    ["空の文", "", "paper"],
    ["名前がない", CSS, "tomato"],
    ["値が 16 進の色でない", CSS, "category-main"],
  ])("取り出せなければ止める: %s", (_, css, name) => {
    expect(() => themeColor(css, name)).toThrow(name);
  });
});
