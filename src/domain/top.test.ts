// 仕様: docs/specs/screens.md#トップ
import { describe, expect, it } from "vitest";
import { toListItem } from "./list";
import { makeRecipe } from "./testing";
import {
  categoryCounts,
  FRESH_COUNT,
  freshItems,
  greeting,
  lastUpdated,
  LOG_COUNT,
  moodTags,
  pickIndex,
  updateLog,
} from "./top";

describe("greeting", () => {
  it("日本時間の朝、昼、夜で変える", () => {
    expect(greeting(new Date("2026-12-08T07:00:00+09:00"))).toBe("おはようございます");
    expect(greeting(new Date("2026-12-08T11:00:00+09:00"))).toBe("こんにちは");
    expect(greeting(new Date("2026-12-08T18:00:00+09:00"))).toBe("こんばんは");
    expect(greeting(new Date("2026-12-08T03:59:00+09:00"))).toBe("こんばんは");
  });
});

describe("categoryCounts", () => {
  it("カテゴリーごとに数え、料理のないカテゴリーは 0", () => {
    const counts = categoryCounts([
      { category: "main" },
      { category: "main" },
      { category: "soup" },
    ]);
    expect(counts).toEqual({ main: 2, side: 0, soup: 1, staple: 0, snack: 0, sweets: 0 });
  });
});

describe("moodTags", () => {
  it("料理に付いている気分のタグだけを、タグの表の順に", () => {
    const items = [
      makeRecipe({
        id: "a",
        tags: [
          { kind: "mood", name: "軽め", sortOrder: 2 },
          { kind: "taste", name: "甘辛", sortOrder: 1 },
        ],
      }),
      makeRecipe({ id: "b", tags: [{ kind: "mood", name: "がっつり", sortOrder: 1 }] }),
    ].map(toListItem);
    expect(moodTags(items)).toEqual(["がっつり", "軽め"]);
    expect(moodTags([])).toEqual([]);
  });
});

describe("freshItems", () => {
  const now = new Date("2026-12-15T12:00:00+09:00");

  it("印の付く料理を、登録か更新の新しい順に、日付の言い方を添えて返す", () => {
    const items = [
      makeRecipe({
        id: "old",
        createdAt: "2026-07-08T12:00:00+09:00",
        updatedAt: "2026-07-08T12:00:00+09:00",
      }),
      makeRecipe({
        id: "updated",
        createdAt: "2026-07-01T12:00:00+09:00",
        updatedAt: "2026-12-12T12:00:00+09:00",
      }),
      makeRecipe({
        id: "new",
        createdAt: "2026-12-10T12:00:00+09:00",
        updatedAt: "2026-12-10T12:00:00+09:00",
      }),
    ].map(toListItem);
    expect(freshItems(items, now).map(({ item, badge, when }) => [item.id, badge, when])).toEqual([
      ["updated", "updated", "12月12日に更新"],
      ["new", "new", "12月10日に登録"],
    ]);
  });

  it("決まった数までにする", () => {
    const items = Array.from({ length: FRESH_COUNT + 2 }, (_, index) =>
      makeRecipe({
        id: `r${index}`,
        createdAt: `2026-12-1${index}T00:00:00+09:00`,
        updatedAt: `2026-12-1${index}T00:00:00+09:00`,
      }),
    ).map(toListItem);
    const fresh = freshItems(items, new Date("2026-12-20T00:00:00+09:00"));
    expect(fresh.map(({ item }) => item.id)).toEqual(["r5", "r4", "r3", "r2"]);
  });
});

describe("updateLog", () => {
  const soup = makeRecipe({
    id: "soup",
    title: "味噌汁",
    summary: "朝ごはん用",
    createdAt: "2026-12-11T09:00:00+09:00",
  });
  const stew = makeRecipe({
    id: "stew",
    title: "キムチチゲ",
    createdAt: "2026-12-01T09:00:00+09:00",
    changes: [
      { date: "2026-12-08", feedback: null, adjustments: "煮込みを15分に延ばした" },
      { date: "2026-12-05", feedback: "おいしかった", adjustments: null },
      { date: "2026-12-01", feedback: null, adjustments: "辛さを控えた" },
    ],
  });

  it("登録と調整を新しい順に並べ、感想だけの記録は出さない", () => {
    expect(updateLog([soup, stew])).toEqual([
      { recipeId: "soup", title: "味噌汁", kind: "created", date: "12/11", note: "朝ごはん用" },
      {
        recipeId: "stew",
        title: "キムチチゲ",
        kind: "adjusted",
        date: "12/8",
        note: "煮込みを15分に延ばした",
      },
      {
        recipeId: "stew",
        title: "キムチチゲ",
        kind: "adjusted",
        date: "12/1",
        note: "辛さを控えた",
      },
      { recipeId: "stew", title: "キムチチゲ", kind: "created", date: "12/1", note: null },
    ]);
  });

  it("同じ日の調整は料理の新しい順にし、同じ料理の中では記録の新しい順にする", () => {
    const newer = makeRecipe({
      id: "newer",
      createdAt: "2026-12-05T09:00:00+09:00",
      changes: [
        { date: "2026-12-10", feedback: null, adjustments: "塩を減らした" },
        { date: "2026-12-08", feedback: null, adjustments: "火を弱めた" },
        { date: "2026-12-08", feedback: null, adjustments: "水を増やした" },
      ],
    });
    const older = makeRecipe({
      id: "older",
      createdAt: "2026-12-01T09:00:00+09:00",
      changes: [{ date: "2026-12-08", feedback: null, adjustments: "砂糖を足した" }],
    });
    expect(updateLog([older, newer]).map((entry) => entry.note)).toEqual([
      "塩を減らした",
      "火を弱めた",
      "水を増やした",
      "砂糖を足した",
    ]);
  });

  it("同じ日の登録は、あとから登録した料理を上にする", () => {
    const morning = makeRecipe({ id: "morning", createdAt: "2026-12-08T08:00:00+09:00" });
    const night = makeRecipe({ id: "night", createdAt: "2026-12-08T20:00:00+09:00" });
    expect(updateLog([morning, night]).map((entry) => entry.recipeId)).toEqual([
      "night",
      "morning",
    ]);
  });

  it("決まった数までにする", () => {
    const recipes = Array.from({ length: LOG_COUNT + 1 }, (_, index) =>
      makeRecipe({ id: `r${index}`, createdAt: `2026-12-1${index}T09:00:00+09:00` }),
    );
    expect(updateLog(recipes).map((entry) => entry.recipeId)).toEqual(["r4", "r3", "r2", "r1"]);
  });
});

describe("lastUpdated", () => {
  it("いちばん新しい登録か更新の日を、日本時間の日付で出す", () => {
    const recipes = [
      { updatedAt: "2026-12-08T03:00:00+00:00" },
      { updatedAt: "2026-12-10T15:30:00+00:00" },
    ];
    expect(lastUpdated(recipes)).toBe("2026年12月11日");
    expect(lastUpdated([])).toBeNull();
  });
});

describe("pickIndex", () => {
  it("料理がなければ null、1 品ならそれ", () => {
    expect(pickIndex(0, null, () => 0.5)).toBeNull();
    expect(pickIndex(1, 0, () => 0.5)).toBe(0);
  });

  it("前に選んだものとは別の料理にする", () => {
    const picks = [0, 0.3, 0.6, 0.99].map((random) => pickIndex(3, 1, () => random));
    expect(picks).toEqual([0, 0, 2, 2]);
    expect(pickIndex(3, null, () => 0.99)).toBe(2);
  });
});
