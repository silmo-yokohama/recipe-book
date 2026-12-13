// 仕様: docs/specs/screens.md#料理の詳細
import { describe, expect, it } from "vitest";
import { formatMonthDay, recipeDateLine } from "./dates";

describe("formatMonthDay", () => {
  it("月と日を「12/8」の形で出す", () => {
    expect(formatMonthDay("2026-12-08T03:00:00+00:00")).toBe("12/8");
  });

  it("日本時間で日付を決める（UTC では前の日でも、日本時間で翌日なら翌日）", () => {
    expect(formatMonthDay("2026-07-11T15:30:00+00:00")).toBe("7/12");
  });
});

describe("recipeDateLine", () => {
  it("登録したままなら、登録した日と「登録」を出す", () => {
    const recipe = {
      createdAt: "2026-12-08T03:00:00+00:00",
      updatedAt: "2026-12-08T03:00:00+00:00",
    };
    expect(recipeDateLine(recipe)).toBe("12/8 登録");
  });

  it("中身を変えていれば、変えた日と「更新」を出す", () => {
    const recipe = {
      createdAt: "2026-12-08T03:00:00+00:00",
      updatedAt: "2026-12-10T03:00:00+00:00",
    };
    expect(recipeDateLine(recipe)).toBe("12/10 更新");
  });
});
