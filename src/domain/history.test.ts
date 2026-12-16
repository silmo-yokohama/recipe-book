// 仕様: docs/specs/screens.md#レシピ
import { describe, expect, it } from "vitest";
import { formatDotDate, historyEntries, tokyoDate } from "./history";

describe("formatDotDate", () => {
  it("月と日の頭の 0 を取り、点でつなぐ", () => {
    expect(formatDotDate("2026-12-08")).toBe("2026.12.8");
    expect(formatDotDate("2026-07-12")).toBe("2026.7.12");
  });

  it("形の違う日付は止める", () => {
    expect(() => formatDotDate("2026/12/08")).toThrow(/日付の形が違う/);
  });
});

describe("tokyoDate", () => {
  it("日本時間の日付にする", () => {
    expect(tokyoDate("2026-12-07T15:30:00+00:00")).toBe("2026-12-08");
    expect(tokyoDate("2026-12-07T14:59:00+00:00")).toBe("2026-12-07");
  });
});

describe("historyEntries", () => {
  it("記録を新しい順に並べ、最後に登録した日を置く", () => {
    const entries = historyEntries({
      createdAt: "2026-07-09T03:00:00+00:00",
      changes: [
        {
          date: "2026-12-08",
          feedback: "大根がもう少しやわらかいほうが好み",
          adjustments: "15 分に延ばした",
        },
        { date: "2026-07-12", feedback: "少し物足りなかった", adjustments: null },
      ],
    });
    expect(entries).toEqual([
      {
        date: "2026.12.8",
        mark: "latest",
        feedback: "大根がもう少しやわらかいほうが好み",
        adjustments: "15 分に延ばした",
      },
      { date: "2026.7.12", mark: "past", feedback: "少し物足りなかった", adjustments: null },
      { date: "2026.7.9", mark: "created", feedback: null, adjustments: null },
    ]);
  });

  it("記録がなければ登録だけを出す", () => {
    expect(historyEntries({ createdAt: "2026-12-16T00:00:00+00:00", changes: [] })).toEqual([
      { date: "2026.12.16", mark: "created", feedback: null, adjustments: null },
    ]);
  });
});
