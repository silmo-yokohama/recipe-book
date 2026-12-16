// 仕様: docs/specs/screens.md#料理の詳細
// 仕様: docs/specs/screens.md#レシピ
// 仕様: docs/specs/screens.md#トップ
import { describe, expect, it } from "vitest";
import {
  formatDotDate,
  formatJapaneseDate,
  formatJapaneseMonthDay,
  formatMonthDay,
  formatShortDate,
  isIsoDate,
  recipeDateLine,
  tokyoDate,
  tokyoHour,
} from "./dates";

describe("formatMonthDay", () => {
  it("月と日を「12/8」の形で出す", () => {
    expect(formatMonthDay("2026-12-08T03:00:00+00:00")).toBe("12/8");
  });

  it("日本時間で日付を決める（UTC では前の日でも、日本時間で翌日なら翌日）", () => {
    expect(formatMonthDay("2026-07-11T15:30:00+00:00")).toBe("7/12");
  });
});

describe("formatShortDate", () => {
  it("日付だけの形を「12/8」の形にする", () => {
    expect(formatShortDate("2026-12-08")).toBe("12/8");
  });

  it("形が違えば止める", () => {
    expect(() => formatShortDate("2026/12/08")).toThrow();
  });
});

describe("formatJapaneseDate", () => {
  it("日本時間の「2026年12月8日」の形にする", () => {
    expect(formatJapaneseDate("2026-12-08T03:00:00+00:00")).toBe("2026年12月8日");
    expect(formatJapaneseDate("2026-12-31T15:30:00+00:00")).toBe("2027年1月1日");
  });

  it("日時でなければ止める", () => {
    expect(() => formatJapaneseDate("あした")).toThrow();
  });
});

describe("formatJapaneseMonthDay", () => {
  it("日本時間の「12月8日」の形にする", () => {
    expect(formatJapaneseMonthDay("2026-12-08T03:00:00+00:00")).toBe("12月8日");
    expect(formatJapaneseMonthDay("2026-07-11T15:30:00+00:00")).toBe("7月12日");
  });
});

describe("tokyoHour", () => {
  it("日本時間の時を 0〜23 で返す", () => {
    expect(tokyoHour(new Date("2026-12-08T15:30:00+00:00"))).toBe(0);
    expect(tokyoHour(new Date("2026-12-08T14:59:00+00:00"))).toBe(23);
    expect(tokyoHour(new Date("2026-12-08T03:00:00+00:00"))).toBe(12);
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

describe("isIsoDate", () => {
  it("YYYY-MM-DD だけを日付だけの形とする", () => {
    expect(isIsoDate("2026-12-08")).toBe(true);
    expect(isIsoDate("2026/12/08")).toBe(false);
    expect(isIsoDate("2026-12-08T00:00:00Z")).toBe(false);
  });
});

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
