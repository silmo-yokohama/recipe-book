// 仕様: docs/specs/screens.md#一覧
import { describe, expect, it } from "vitest";
import {
  CARD_TAG_COUNT,
  cardTags,
  normalizeForSearch,
  selectRecipes,
  toListItem,
  viewCountOf,
  type ListQuery,
} from "./list";
import { makeRecipe } from "./testing";

const chige = makeRecipe({
  id: "20260709-uyu8",
  title: "至高のキムチチゲ",
  category: "main",
  mainFoods: ["鶏肉", "キムチ", "豆腐"],
  createdAt: "2026-07-09T10:00:00+09:00",
});
const komatsuna = makeRecipe({
  id: "20260709-pwhd",
  title: "鶏ささみと小松菜の甘辛炒め",
  category: "side",
  mainFoods: ["鶏肉", "小松菜"],
  isFavorite: true,
  createdAt: "2026-07-09T09:00:00+09:00",
});
const karaage = makeRecipe({
  id: "20260720-7hby",
  title: "カリカリ胸肉のスパイス唐揚げ",
  category: "main",
  mainFoods: ["鶏肉"],
  createdAt: "2026-07-20T10:00:00+09:00",
});
const recipes = [chige, komatsuna, karaage];

const query = (overrides: Partial<ListQuery> = {}): ListQuery => ({
  text: "",
  category: null,
  favoritesOnly: false,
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
    const recipe = makeRecipe({ tags: ["韓国", "辛い"], summary: "概要", sourceUrl: null });
    expect(toListItem(recipe)).toEqual({
      id: recipe.id,
      title: recipe.title,
      category: recipe.category,
      mainFoods: recipe.mainFoods,
      tags: ["韓国", "辛い"],
      isFavorite: recipe.isFavorite,
      createdAt: recipe.createdAt,
      updatedAt: recipe.updatedAt,
    });
  });
});

describe("cardTags", () => {
  it("前から決まった数までを出す", () => {
    expect(CARD_TAG_COUNT).toBe(2);
    expect(cardTags(["韓国", "煮る", "辛い"])).toEqual(["韓国", "煮る"]);
  });

  it("足りなければあるぶんだけ出す", () => {
    expect(cardTags(["和"])).toEqual(["和"]);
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
