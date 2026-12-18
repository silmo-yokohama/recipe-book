// 仕様: docs/specs/screens.md#一覧
import { describe, expect, it } from "vitest";
import {
  CARD_TAG_COUNT,
  cardTags,
  foodSuggestions,
  keepLimit,
  LIST_PAGE_SIZE,
  listQueryKey,
  normalizeForSearch,
  selectRecipes,
  showMore,
  shownCount,
  toListItem,
  viewCountOf,
  type ListQuery,
} from "./list";
import type { Tag } from "./tags";
import { makeRecipe } from "./testing";

const wa: Tag = { kind: "cuisine", name: "和", sortOrder: 10 };
const kankoku: Tag = { kind: "cuisine", name: "韓国", sortOrder: 13 };
const niru: Tag = { kind: "method", name: "煮る", sortOrder: 21 };
const karai: Tag = { kind: "taste", name: "辛い", sortOrder: 33 };
const amakara: Tag = { kind: "taste", name: "甘辛", sortOrder: 30 };

const chige = makeRecipe({
  id: "20260709-uyu8",
  title: "至高のキムチチゲ",
  category: "main",
  mainFoods: ["鶏肉", "キムチ", "豆腐"],
  tags: [kankoku, niru, karai],
  createdAt: "2026-07-09T10:00:00+09:00",
});
const komatsuna = makeRecipe({
  id: "20260709-pwhd",
  title: "鶏ささみと小松菜の甘辛炒め",
  category: "side",
  mainFoods: ["鶏肉", "小松菜"],
  tags: [wa, amakara],
  isFavorite: true,
  createdAt: "2026-07-09T09:00:00+09:00",
});
const karaage = makeRecipe({
  id: "20260720-7hby",
  title: "カリカリ胸肉のスパイス唐揚げ",
  category: "main",
  mainFoods: ["鶏肉"],
  tags: [wa, karai],
  createdAt: "2026-07-20T10:00:00+09:00",
});
const recipes = [chige, komatsuna, karaage];

const query = (overrides: Partial<ListQuery> = {}): ListQuery => ({
  text: "",
  category: null,
  favoritesOnly: false,
  tags: [],
  sort: "new",
  ...overrides,
});

const ids = (items: { id: string }[]) => items.map((item) => item.id);

describe("normalizeForSearch", () => {
  it("全角と半角、大文字と小文字、カタカナとひらがなをそろえる", () => {
    expect(normalizeForSearch("ＫＩＭＣＨＩ キムチ")).toBe("kimchi きむち");
  });
});

describe("selectRecipes", () => {
  it("条件がなければ新しい順に全部出す", () => {
    expect(ids(selectRecipes(recipes, query()))).toEqual([karaage.id, chige.id, komatsuna.id]);
  });

  it("古い順", () => {
    expect(ids(selectRecipes(recipes, query({ sort: "old" })))).toEqual([
      komatsuna.id,
      chige.id,
      karaage.id,
    ]);
  });

  it("よく見る順。同じ回数なら新しい順、記録がなければ 0 回", () => {
    const counts = { [komatsuna.id]: 5, [chige.id]: 2, [karaage.id]: 2 };
    expect(ids(selectRecipes(recipes, query({ sort: "views" }), counts))).toEqual([
      komatsuna.id,
      karaage.id,
      chige.id,
    ]);
    expect(ids(selectRecipes(recipes, query({ sort: "views" }), { [chige.id]: 1 }))).toEqual([
      chige.id,
      karaage.id,
      komatsuna.id,
    ]);
  });

  it("料理名で探す", () => {
    expect(ids(selectRecipes(recipes, query({ text: "唐揚げ" })))).toEqual([karaage.id]);
  });

  it("主な食材で探す。カタカナとひらがなは区別しない", () => {
    expect(ids(selectRecipes(recipes, query({ text: "きむち" })))).toEqual([chige.id]);
    expect(ids(selectRecipes(recipes, query({ text: "小松菜" })))).toEqual([komatsuna.id]);
  });

  it("空白で区切ると、どれも含むものに絞る", () => {
    expect(ids(selectRecipes(recipes, query({ text: "鶏肉　豆腐" })))).toEqual([chige.id]);
  });

  it("カテゴリーで絞る", () => {
    expect(ids(selectRecipes(recipes, query({ category: "side" })))).toEqual([komatsuna.id]);
  });

  it("お気に入りだけを出す", () => {
    expect(ids(selectRecipes(recipes, query({ favoritesOnly: true })))).toEqual([komatsuna.id]);
  });

  it("同じ種類のタグはどれか 1 つに合えばよい", () => {
    expect(ids(selectRecipes(recipes, query({ tags: ["和", "韓国"] })))).toEqual([
      karaage.id,
      chige.id,
      komatsuna.id,
    ]);
  });

  it("ちがう種類のタグは、どれにも合うものに絞る", () => {
    expect(ids(selectRecipes(recipes, query({ tags: ["和", "辛い"] })))).toEqual([karaage.id]);
    expect(ids(selectRecipes(recipes, query({ tags: ["韓国", "甘辛"] })))).toEqual([]);
  });

  it("どのレシピにもないタグは無視する", () => {
    expect(ids(selectRecipes(recipes, query({ tags: ["煮る", "おもてなし"] })))).toEqual([
      chige.id,
    ]);
  });

  it("合うものがなければ空", () => {
    expect(selectRecipes(recipes, query({ text: "カレー" }))).toEqual([]);
  });

  it("元の並びは変えない", () => {
    const original = [...recipes];
    selectRecipes(recipes, query({ sort: "old" }));
    expect(recipes).toEqual(original);
  });
});

describe("toListItem", () => {
  it("一覧で使う項目だけを取り出し、材料や手順は持たない", () => {
    const tags: Tag[] = [
      { kind: "cuisine", name: "韓国", sortOrder: 13 },
      { kind: "taste", name: "辛い", sortOrder: 33 },
    ];
    const recipe = makeRecipe({
      tags,
      summary: "概要",
      sourceUrl: null,
      photoUrl: "https://example.com/photo.jpg",
    });
    expect(toListItem(recipe)).toEqual({
      id: recipe.id,
      title: recipe.title,
      category: recipe.category,
      mainFoods: recipe.mainFoods,
      tags,
      isFavorite: recipe.isFavorite,
      photoUrl: "https://example.com/photo.jpg",
      createdAt: recipe.createdAt,
      updatedAt: recipe.updatedAt,
    });
  });
});

describe("foodSuggestions", () => {
  it("使う料理の多い順。同じ数なら名前の順", () => {
    expect(foodSuggestions(recipes, "")).toEqual([
      { name: "鶏肉", count: 3 },
      { name: "キムチ", count: 1 },
      { name: "小松菜", count: 1 },
      { name: "豆腐", count: 1 },
    ]);
  });

  it("検索の文字を含む食材だけにする。カタカナとひらがなは区別しない", () => {
    expect(foodSuggestions(recipes, " きむ ")).toEqual([{ name: "キムチ", count: 1 }]);
    expect(foodSuggestions(recipes, "カレー")).toEqual([]);
  });

  it("1 つの料理に同じ食材が 2 回あっても 1 品と数える", () => {
    const twice = makeRecipe({ mainFoods: ["卵", "卵"] });
    expect(foodSuggestions([twice], "")).toEqual([{ name: "卵", count: 1 }]);
  });
});

describe("cardTags", () => {
  it("前から決まった数までを出す", () => {
    expect(CARD_TAG_COUNT).toBe(2);
    expect(cardTags([kankoku, niru, karai])).toEqual(["韓国", "煮る"]);
  });

  it("足りなければあるぶんだけ出す", () => {
    expect(cardTags([wa])).toEqual(["和"]);
    expect(cardTags([])).toEqual([]);
  });
});

describe("viewCountOf", () => {
  it("閲覧数を返す", () => {
    expect(viewCountOf({ a: 3 }, "a")).toBe(3);
  });

  it("一度も開いていないレシピは 0 回", () => {
    expect(viewCountOf({ a: 3 }, "b")).toBe(0);
  });
});

describe("listQueryKey", () => {
  const base: ListQuery = {
    text: "鶏",
    category: null,
    favoritesOnly: false,
    tags: ["和", "辛い"],
    sort: "new",
  };

  it("結果の変わらない違い（前後の空白、タグを選んだ順）は同じにする", () => {
    expect(listQueryKey({ ...base, text: " 鶏 ", tags: ["辛い", "和"] })).toBe(listQueryKey(base));
  });

  it.each<[string, Partial<ListQuery>]>([
    ["検索の文字", { text: "豚" }],
    ["カテゴリー", { category: "main" }],
    ["お気に入り", { favoritesOnly: true }],
    ["タグ", { tags: ["和"] }],
    ["並び順", { sort: "old" }],
  ])("%sが変わると変わる", (_, change) => {
    expect(listQueryKey({ ...base, ...change })).not.toBe(listQueryKey(base));
  });
});

describe("shownCount と showMore", () => {
  it("初めは決まった数だけ出す", () => {
    expect(shownCount(null, "a")).toBe(LIST_PAGE_SIZE);
  });

  it("もっと見るを押すたびに、決まった数ずつ足す", () => {
    const once = showMore(null, "a");
    expect(shownCount(once, "a")).toBe(LIST_PAGE_SIZE * 2);
    expect(shownCount(showMore(once, "a"), "a")).toBe(LIST_PAGE_SIZE * 3);
  });

  it("条件が変わったら最初の数に戻し、そこから足す", () => {
    const opened = showMore(showMore(null, "a"), "a");
    expect(shownCount(opened, "b")).toBe(LIST_PAGE_SIZE);
    expect(shownCount(showMore(opened, "b"), "b")).toBe(LIST_PAGE_SIZE * 2);
  });

  it("条件を変えて元に戻しても、前に広げた数は戻らない", () => {
    const opened = showMore(showMore(null, "a"), "a");
    const afterChange = keepLimit(opened, "b");
    expect(afterChange).toBeNull();
    expect(shownCount(keepLimit(afterChange, "a"), "a")).toBe(LIST_PAGE_SIZE);
  });

  it("条件が同じなら、広げた数をそのまま持つ", () => {
    const opened = showMore(null, "a");
    expect(keepLimit(opened, "a")).toBe(opened);
  });

  it("2 列でそろうよう、決まった数は偶数", () => {
    expect(LIST_PAGE_SIZE % 2).toBe(0);
  });
});
