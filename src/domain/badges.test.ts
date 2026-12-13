// 仕様: docs/specs/screens.md#一覧
import { describe, expect, it } from "vitest";
import { recipeBadge, wasEdited } from "./badges";

const now = new Date("2026-12-15T12:00:00+09:00");

describe("recipeBadge", () => {
  it("登録から 14 日以内は NEW", () => {
    const recipe = {
      createdAt: "2026-12-02T12:00:01+09:00",
      updatedAt: "2026-12-02T12:00:01+09:00",
    };
    expect(recipeBadge(recipe, now)).toBe("new");
  });

  it("ちょうど 14 日たつと NEW は消える", () => {
    const recipe = {
      createdAt: "2026-12-01T12:00:00+09:00",
      updatedAt: "2026-12-01T12:00:00+09:00",
    };
    expect(recipeBadge(recipe, now)).toBeNull();
  });

  it("登録が古く、中身を変えてから 14 日以内は更新", () => {
    const recipe = {
      createdAt: "2026-07-09T10:00:00+09:00",
      updatedAt: "2026-12-10T10:00:00+09:00",
    };
    expect(recipeBadge(recipe, now)).toBe("updated");
  });

  it("登録も更新も 14 日以内なら NEW を出す", () => {
    const recipe = {
      createdAt: "2026-12-10T10:00:00+09:00",
      updatedAt: "2026-12-12T10:00:00+09:00",
    };
    expect(recipeBadge(recipe, now)).toBe("new");
  });

  it("中身を変えていなければ更新は出さない", () => {
    const recipe = {
      createdAt: "2026-07-09T10:00:00+09:00",
      updatedAt: "2026-07-09T10:00:00+09:00",
    };
    expect(recipeBadge(recipe, now)).toBeNull();
  });
});

describe("wasEdited", () => {
  it("作った時刻のままなら変えていない", () => {
    const at = "2026-12-08T12:00:00+09:00";
    expect(wasEdited({ createdAt: at, updatedAt: at })).toBe(false);
  });

  it("作ったあとの時刻なら変えた", () => {
    expect(
      wasEdited({ createdAt: "2026-12-08T12:00:00+09:00", updatedAt: "2026-12-08T12:00:01+09:00" }),
    ).toBe(true);
  });
});
