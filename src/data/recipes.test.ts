// 仕様: docs/specs/data.md#材料と手順の形
import { describe, expect, it, vi } from "vitest";
import { UNITS } from "@/domain/testing";
import type { Unit } from "@/domain/recipe";
import type { Json, Tables } from "./database.types";
import { makeRecipe } from "@/domain/testing";
import {
  loadRecipes,
  photoUrl,
  RecipeDataError,
  toRecipe,
  toUnits,
  withChanges,
  withPairs,
} from "./recipes";
import { SUPABASE_URL, type Fetch } from "./supabase";
import { publicUrl } from "../../supabase/functions/recipe-photo/index";

const units = new Map(Object.values(UNITS).map((unit) => [unit.code, unit]));

function phasesWith(overrides: { ingredients?: Json[]; steps?: Json[] } = {}): Json[] {
  return [
    {
      stage: "下ごしらえ",
      name: "下味を付ける",
      ingredients: overrides.ingredients ?? [
        { no: 1, name: "鶏むね肉", amount: 300, amountMax: null, unit: "g", note: "皮なし" },
        { no: 2, name: "塩", amount: null, amountMax: null, unit: "少々", note: null },
      ],
      steps: overrides.steps ?? [{ text: "{1}を切り、{2:name}をふる", diagram: null }],
    },
    {
      stage: "調理",
      name: "焼く",
      ingredients: [{ no: 3, name: "醤油", amount: 1.5, amountMax: null, unit: "大さじ" }],
      steps: [{ text: "{1:name}を焼き、{3}をからめる" }],
    },
  ];
}

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "20261201-aaaa",
    title: "鶏むね肉の照り焼き",
    summary: "甘辛い照り焼き",
    category: "main" as const,
    source_url: "https://youtu.be/abc",
    main_foods: ["鶏肉"],
    is_favorite: false,
    photo_path: null as string | null,
    created_at: "2026-12-01T00:00:00+00:00",
    updated_at: "2026-12-02T00:00:00+00:00",
    phases: phasesWith(),
    changes_from_source: [{ what: "砂糖を減らした", why: "甘さを控えめにするため" }],
    nutrition: null as Json,
    recipe_tags: [
      { tags: { kind: "taste" as const, name: "甘辛", sort_order: 30 } },
      { tags: { kind: "cuisine" as const, name: "和", sort_order: 10 } },
    ],
    ...overrides,
  };
}

/** 見本の単位を Supabase の行の形に戻す */
function unitRow(unit: Unit, overrides: Partial<Tables<"units">> = {}) {
  return {
    code: unit.code,
    scalable: unit.scalable,
    placement: unit.placement,
    amount_style: unit.amountStyle,
    teaspoons: unit.spoon?.teaspoons ?? null,
    ...overrides,
  };
}

const unitRows = Object.values(UNITS).map((unit) => unitRow(unit));

describe("toUnits", () => {
  it("単位の行を画面の形に直し、大さじと小さじには大小のさじを持たせる", () => {
    const converted = toUnits(unitRows);
    expect(converted.get("大さじ")).toEqual(UNITS.tablespoon);
    expect(converted.get("小さじ")).toEqual(UNITS.teaspoon);
    expect(converted.get("g")).toEqual(UNITS.g);
  });

  it("teaspoons を持つ単位がなければ、どの単位もさじとして扱わない", () => {
    const rows = unitRows.map((row) => ({ ...row, teaspoons: null }));
    expect([...toUnits(rows).values()].every((unit) => unit.spoon === null)).toBe(true);
  });

  it("決まりにない書き方なら止める", () => {
    expect(() => toUnits([unitRow(UNITS.g, { placement: "middle" })])).toThrow(RecipeDataError);
    expect(() => toUnits([unitRow(UNITS.g, { amount_style: "roman" })])).toThrow(/amount_style/);
  });

  it.each([
    ["さじが 1 つだけ", [unitRow(UNITS.tablespoon)]],
    [
      "さじが 3 つある",
      [...unitRows, unitRow(UNITS.g, { code: "カップ", teaspoons: 40, placement: "before" })],
    ],
    [
      "大きいさじが小さいさじの整数倍でない",
      [unitRow(UNITS.tablespoon, { teaspoons: 2.5 }), unitRow(UNITS.teaspoon)],
    ],
    [
      "2 つのさじが同じ大きさ",
      [unitRow(UNITS.tablespoon, { teaspoons: 1 }), unitRow(UNITS.teaspoon)],
    ],
  ])("teaspoons の入れ方がおかしければ止める: %s", (_, rows) => {
    expect(() => toUnits(rows)).toThrow(/teaspoons/);
  });

  it("掛け算しない単位に teaspoons があれば止める", () => {
    expect(() =>
      toUnits([unitRow(UNITS.tablespoon, { scalable: false }), unitRow(UNITS.teaspoon)]),
    ).toThrow("teaspoons があるのに掛け算しない単位");
  });
});

describe("photoUrl", () => {
  it("場所の区切りごとに URL で使える形にする", () => {
    expect(photoUrl("20261201-aaaa/a b.jpg")).toBe(
      "https://qvleoaszrtkjofslfkwg.supabase.co/storage/v1/object/public/recipe-photos/20261201-aaaa/a%20b.jpg",
    );
  });

  it("写真を置く Edge Function が返す URL と同じになる", () => {
    const path = "20261201-aaaa/20261217030405-1.png";
    expect(photoUrl(path)).toBe(publicUrl(SUPABASE_URL, path));
  });
});

describe("toRecipe", () => {
  it("写真の場所を公開の URL に直し、なければ null にする", () => {
    expect(
      toRecipe(makeRow({ photo_path: "20261201-aaaa/20261217030405-1.jpg" }), units).photoUrl,
    ).toBe(
      "https://qvleoaszrtkjofslfkwg.supabase.co/storage/v1/object/public/recipe-photos/20261201-aaaa/20261217030405-1.jpg",
    );
    expect(toRecipe(makeRow(), units).photoUrl).toBeNull();
  });

  it("行を画面の形に直す", () => {
    const recipe = toRecipe(makeRow(), units);
    expect(recipe).toMatchObject({
      id: "20261201-aaaa",
      title: "鶏むね肉の照り焼き",
      category: "main",
      sourceUrl: "https://youtu.be/abc",
      tags: [
        { kind: "cuisine", name: "和", sortOrder: 10 },
        { kind: "taste", name: "甘辛", sortOrder: 30 },
      ],
      createdAt: "2026-12-01T00:00:00+00:00",
      updatedAt: "2026-12-02T00:00:00+00:00",
      changesFromSource: [{ what: "砂糖を減らした", why: "甘さを控えめにするため" }],
    });
    expect(recipe.phases[0].ingredients[0]).toEqual({
      no: 1,
      name: "鶏むね肉",
      amount: 300,
      amountMax: null,
      unit: UNITS.g,
      note: "皮なし",
    });
    expect(recipe.phases[1].ingredients[0].note).toBeNull();
    expect(recipe.phases[0].steps).toEqual([
      { text: "{1}を切り、{2:name}をふる", tip: null, diagram: null },
    ]);
  });

  it("手順の補足（tip）を読む", () => {
    const steps = [{ text: "{1}を切る", tip: "厚みをそろえると火が均一に通る" }];
    const recipe = toRecipe(makeRow({ phases: phasesWith({ steps }) }), units);
    expect(recipe.phases[0].steps[0].tip).toBe("厚みをそろえると火が均一に通る");
  });

  it("同じ大きな区切りが続けて並べば、1 つの区切りの作業として読む", () => {
    const phases = [
      { stage: "下ごしらえ", name: "下味を付ける", ingredients: [], steps: [] },
      { stage: "下ごしらえ", name: "衣を付ける", ingredients: [], steps: [] },
      { stage: "調理", name: "揚げる", ingredients: [], steps: [] },
    ];
    const recipe = toRecipe(makeRow({ phases }), units);
    expect(recipe.phases.map((phase) => [phase.stage, phase.name])).toEqual([
      ["下ごしらえ", "下味を付ける"],
      ["下ごしらえ", "衣を付ける"],
      ["調理", "揚げる"],
    ]);
  });

  it("出典がなくてもよい", () => {
    expect(toRecipe(makeRow({ source_url: null }), units).sourceUrl).toBeNull();
  });

  it.each([
    ["材料と手順が空", { phases: [] }, /1 つもない/],
    ["フェーズに名前がない", { phases: [{ name: "", ingredients: [], steps: [] }] }, /名前/],
    [
      "材料が並びでない",
      { phases: [{ stage: "s", name: "a", ingredients: {}, steps: [] }] },
      /並びになって/,
    ],
    ["大きな区切りがない", { phases: [{ name: "a", ingredients: [], steps: [] }] }, /stage/],
    [
      "大きな区切りが空白だけ",
      { phases: [{ stage: "\u3000", name: "a", ingredients: [], steps: [] }] },
      /stage/,
    ],
    [
      "大きな区切りが文字でない",
      { phases: [{ stage: 1, name: "a", ingredients: [], steps: [] }] },
      /stage/,
    ],
    [
      "同じ大きな区切りが離れて並ぶ",
      {
        phases: [
          { stage: "下ごしらえ", name: "a", ingredients: [], steps: [] },
          { stage: "調理", name: "b", ingredients: [], steps: [] },
          { stage: "下ごしらえ", name: "c", ingredients: [], steps: [] },
        ],
      },
      /「下ごしらえ」が離れて/,
    ],
    ["出典の URL が読めない", { source_url: "javascript:alert(1)" }, /出典の URL/],
    ["元から変えたところに理由がない", { changes_from_source: [{ what: "x" }] }, /理由/],
    ["元から変えたところが並びでない", { changes_from_source: {} }, /並びでない/],
  ])("%s なら止める", (_, overrides, message) => {
    expect(() => toRecipe(makeRow(overrides), units)).toThrow(message);
  });

  it.each([
    ["材料が形になっていない", ["鶏肉"], /形になっていない/],
    ["番号がない", [{ name: "a", amount: 1, amountMax: null, unit: "g" }], /番号/],
    ["名前がない", [{ no: 1, name: " ", amount: 1, amountMax: null, unit: "g" }], /名前/],
    ["分量が文字", [{ no: 1, name: "a", amount: "1", amountMax: null, unit: "g" }], /分量/],
    ["補足が数", [{ no: 1, name: "a", amount: 1, amountMax: null, unit: "g", note: 1 }], /補足/],
    [
      "単位が units にない",
      [{ no: 1, name: "a", amount: 1, amountMax: null, unit: "斤" }],
      /units/,
    ],
    [
      "掛け算する単位で分量がない",
      [{ no: 1, name: "a", amount: null, amountMax: null, unit: "g" }],
      /0 より大きくない/,
    ],
    ["範囲が逆", [{ no: 1, name: "a", amount: 2, amountMax: 1, unit: "個" }], /amountMax/],
    [
      "掛け算しない単位で分量がある",
      [{ no: 1, name: "a", amount: 1, amountMax: null, unit: "少々" }],
      /分量がある/,
    ],
  ])("材料の%sなら止める", (_, ingredients, message) => {
    const row = makeRow({ phases: phasesWith({ ingredients, steps: [] }) });
    expect(() => toRecipe(row, units)).toThrow(message);
  });

  it("どのレシピのどこがおかしいかを示す", () => {
    const row = makeRow({
      phases: phasesWith({
        ingredients: [{ no: 1, name: "a", amount: 1, amountMax: null, unit: "斤" }],
      }),
    });
    expect(() => toRecipe(row, units)).toThrow("20261201-aaaa の phases[0].ingredients[0]");
  });

  it("材料の番号が重なっていたら止める", () => {
    const ingredients = [{ no: 3, name: "a", amount: 1, amountMax: null, unit: "g" }];
    expect(() =>
      toRecipe(makeRow({ phases: phasesWith({ ingredients, steps: [] }) }), units),
    ).toThrow(/重なっている: 3/);
  });

  it.each([
    ["文がない", [{ text: "" }], /文（text）がない/],
    ["ない材料を指す", [{ text: "{9}を切る" }], /\{9\}/],
    ["読めない差し込みがある", [{ text: "{1:amount}を切る" }], /読めない差し込み/],
    ["補足が空", [{ text: "{1}を切る", tip: "" }], /補足（tip）が文になっていない/],
    [
      "補足が全角の空白だけ",
      [{ text: "{1}を切る", tip: "\u3000" }],
      /補足（tip）が文になっていない/,
    ],
    ["補足が改行だけ", [{ text: "{1}を切る", tip: " \n" }], /補足（tip）が文になっていない/],
    ["補足が文字でない", [{ text: "{1}を切る", tip: 1 }], /補足（tip）が文になっていない/],
    [
      "補足に差し込みがある",
      [{ text: "{1}を切る", tip: "{1}は冷やす" }],
      /補足には材料を差し込めない/,
    ],
  ])("手順の%sなら止める", (_, steps, message) => {
    expect(() => toRecipe(makeRow({ phases: phasesWith({ steps }) }), units)).toThrow(message);
  });
});

const PER_SERVING = {
  energyKcal: 397,
  proteinG: 26,
  fatG: 21.9,
  carbohydrateG: 19.6,
  fiberG: 0.5,
  saltG: 3.2,
  vitaminAUg: 40,
  vitaminDUg: 0.5,
  vitaminEMg: 1.2,
  vitaminKUg: 65,
  vitaminB1Mg: 0.11,
  vitaminB2Mg: 0.17,
  niacinMg: 12.2,
  vitaminB6Mg: 0.52,
  vitaminB12Ug: 0.5,
  folateUg: 25,
  vitaminCMg: 2,
  potassiumMg: 420,
  calciumMg: 67,
  magnesiumMg: 65,
  ironMg: 1.6,
  zincMg: 2.5,
};

describe("toRecipe の栄養", () => {
  it("栄養の概算がなければ null", () => {
    expect(toRecipe(makeRow(), units).nutrition).toBeNull();
  });

  it("1 人分の量とまとめと補うひとことを読む", () => {
    const nutrition = {
      perServing: PER_SERVING,
      summary: "たんぱく質がしっかり摂れる",
      advice: "食物繊維が足りないので、きのこの副菜を合わせるとよい",
    };
    expect(toRecipe(makeRow({ nutrition }), units).nutrition).toEqual(nutrition);
  });

  it("まとめと補うひとことはなくてもよい", () => {
    const row = makeRow({ nutrition: { perServing: PER_SERVING } });
    expect(toRecipe(row, units).nutrition).toMatchObject({ summary: null, advice: null });
  });

  it("1 人分の量がなければ止める", () => {
    expect(() => toRecipe(makeRow({ nutrition: { summary: "まとめ" } }), units)).toThrow(
      "1 人分の量（perServing）がない",
    );
  });

  it.each([
    ["ない", undefined],
    ["文字", "26"],
    ["負の数", -1],
  ])("項目が%sなら止める", (_, proteinG) => {
    const row = makeRow({ nutrition: { perServing: { ...PER_SERVING, proteinG } } });
    expect(() => toRecipe(row, units)).toThrow("proteinG が 0 以上の数でない");
  });

  it.each([
    ["まとめ", "summary"],
    ["補うひとこと", "advice"],
  ])("%sが文でなければ止める", (name, key) => {
    for (const text of [" ", 1]) {
      const row = makeRow({ nutrition: { perServing: PER_SERVING, [key]: text } });
      expect(() => toRecipe(row, units)).toThrow(`${name}（${key}）が文でも null でもない`);
    }
  });
});

describe("toRecipe の図解", () => {
  const stepWith = (diagram: Json) =>
    toRecipe(makeRow({ phases: phasesWith({ steps: [{ text: "{1}を切る", diagram }] }) }), units)
      .phases[0].steps[0].diagram;

  it("切り方、火加減、流れの図を読む", () => {
    expect(
      stepWith({ kind: "cut", content: { food: "玉ねぎ", name: "薄切り" }, caption: "2〜3mm" }),
    ).toEqual({ kind: "cut", food: "玉ねぎ", name: "薄切り", caption: "2〜3mm" });
    expect(stepWith({ kind: "heat", content: { level: "中火" }, caption: "鍋底に届く" })).toEqual({
      kind: "heat",
      level: "中火",
      caption: "鍋底に届く",
    });
    expect(
      stepWith({
        kind: "flow",
        content: {
          segments: [
            { label: "煮る", minutes: 5 },
            { label: "冷ます", minutes: 30 },
          ],
        },
        caption: "沸騰してから",
      }),
    ).toEqual({
      kind: "flow",
      segments: [
        { label: "煮る", minutes: 5 },
        { label: "冷ます", minutes: 30 },
      ],
      caption: "沸騰してから",
    });
  });

  it("自由な図は、安全な形に整え、印の名前にレシピと手順の場所を付ける", () => {
    const diagram = stepWith({
      kind: "free",
      content: {
        svg: '<svg viewBox="0 0 10 10" width="400"><marker id="ar"/><path d="M0 0" marker-end="url(#ar)"/></svg>',
      },
      caption: "切り込みは 1 本",
    });
    expect(diagram).toEqual({
      kind: "free",
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><marker id="fig-20261201-aaaa-0-0-ar"></marker><path d="M0 0" marker-end="url(#fig-20261201-aaaa-0-0-ar)"></path></svg>',
      caption: "切り込みは 1 本",
    });
  });

  it("図解がなくてもよい", () => {
    expect(stepWith(null)).toBeNull();
  });

  it.each([
    ["一言がない", { kind: "heat", content: { level: "中火" }, caption: " " }, /一言（caption）/],
    ["中身がない", { kind: "heat", caption: "x" }, /中身（content）/],
    ["知らない種類", { kind: "photo", content: {}, caption: "x" }, /種類（kind）が読めない/],
    [
      "切り方の名前がない",
      { kind: "cut", content: { food: "玉ねぎ" }, caption: "x" },
      /切り方（name）/,
    ],
    [
      "知らない火加減",
      { kind: "heat", content: { level: "とろ火" }, caption: "x" },
      /火加減（level）/,
    ],
    ["区間がない", { kind: "flow", content: { segments: [] }, caption: "x" }, /区間（segments）/],
    [
      "分数が 0",
      { kind: "flow", content: { segments: [{ label: "煮る", minutes: 0 }] }, caption: "x" },
      /0 より大きい分数/,
    ],
    [
      "区間の名前がない",
      { kind: "flow", content: { segments: [{ minutes: 3 }] }, caption: "x" },
      /区間の名前（label）/,
    ],
    ["SVG がない", { kind: "free", content: {}, caption: "x" }, /自由な図の SVG がない/],
    [
      "SVG に使えない要素がある",
      { kind: "free", content: { svg: '<svg viewBox="0 0 1 1"><script/></svg>' }, caption: "x" },
      /自由な図の SVG: 使えない要素: script/,
    ],
  ])("%s なら止める", (_, diagram, message) => {
    expect(() => stepWith(diagram)).toThrow(RecipeDataError);
    expect(() => stepWith(diagram)).toThrow(message);
  });
});

describe("withChanges", () => {
  const first = makeRecipe({ id: "20261216-aaaa" });
  const second = makeRecipe({ id: "20261216-bbbb" });
  const row = (overrides: Record<string, unknown> = {}) => ({
    recipe_id: "20261216-aaaa",
    changed_on: "2026-12-08",
    feedback: "少し物足りなかった",
    adjustments: "白だしを増やした",
    ...overrides,
  });

  it("変更履歴を、渡された順のままレシピに持たせる", () => {
    const recipes = withChanges(
      [first, second],
      [row(), row({ changed_on: "2026-07-12", feedback: null })],
    );
    expect(recipes[0].changes).toEqual([
      { date: "2026-12-08", feedback: "少し物足りなかった", adjustments: "白だしを増やした" },
      { date: "2026-07-12", feedback: null, adjustments: "白だしを増やした" },
    ]);
    expect(recipes[1]).toBe(second);
  });

  it.each([
    ["ないレシピを指す", row({ recipe_id: "20261216-zzzz" }), "レシピがない"],
    ["日付の形が違う", row({ changed_on: "2026/12/08" }), "日付（changed_on）の形が違う"],
    ["感想が空の文", row({ feedback: " " }), "感想（feedback）が空の文"],
    ["感想も調整もない", row({ feedback: null, adjustments: null }), "感想（feedback）も調整"],
  ])("%s なら止める", (_, changeRow, message) => {
    expect(() => withChanges([first], [changeRow])).toThrow(message);
  });
});

describe("withPairs", () => {
  const soupPhoto = "https://example.com/20261216-bbbb/1.jpg";
  const soup = makeRecipe({
    id: "20261216-bbbb",
    title: "けんちん汁",
    category: "soup",
    photoUrl: soupPhoto,
  });
  const main = makeRecipe({ id: "20261216-aaaa", title: "手羽元の生姜煮", category: "main" });
  const side = makeRecipe({ id: "20261215-cccc", title: "青菜のおひたし", category: "side" });

  it("組の両方のレシピに、相手を写真と一緒に新しい順で持たせる", () => {
    const recipes = withPairs(
      [soup, main, side],
      [
        { recipe_a: "20261215-cccc", recipe_b: "20261216-aaaa", reason: "塩分が控えめで釣り合う" },
        { recipe_a: "20261216-aaaa", recipe_b: "20261216-bbbb", reason: "和の献立になる" },
      ],
    );
    expect(recipes.find(({ id }) => id === main.id)?.pairs).toEqual([
      {
        id: soup.id,
        title: "けんちん汁",
        category: "soup",
        photoUrl: soupPhoto,
        reason: "和の献立になる",
      },
      {
        id: side.id,
        title: "青菜のおひたし",
        category: "side",
        photoUrl: null,
        reason: "塩分が控えめで釣り合う",
      },
    ]);
    expect(recipes.find(({ id }) => id === side.id)?.pairs).toEqual([
      {
        id: main.id,
        title: "手羽元の生姜煮",
        category: "main",
        photoUrl: null,
        reason: "塩分が控えめで釣り合う",
      },
    ]);
  });

  it("組のないレシピは相手を持たない", () => {
    expect(withPairs([soup, main], [])).toEqual([soup, main]);
  });

  it("ないレシピを指す組があれば止める", () => {
    const rows = [{ recipe_a: "20261216-aaaa", recipe_b: "20261216-zzzz", reason: "理由" }];
    expect(() => withPairs([main], rows)).toThrow("レシピがない");
  });

  it("理由がなければ止める", () => {
    const rows = [{ recipe_a: "20261216-aaaa", recipe_b: "20261216-bbbb", reason: "" }];
    expect(() => withPairs([soup, main], rows)).toThrow("理由（reason）がない");
  });
});

describe("loadRecipes", () => {
  it("単位とレシピを読み、画面の形にして返す", async () => {
    const fetchImpl = vi.fn<Fetch>(async (input) => {
      const url = String(input);
      const body = url.includes("/units?")
        ? unitRows
        : url.includes("/recipe_pairs?")
          ? [
              {
                recipe_a: "20261201-aaaa",
                recipe_b: "20261202-bbbb",
                reason: "汁物を足すと献立になる",
              },
            ]
          : url.includes("/recipe_changes?")
            ? [
                {
                  recipe_id: "20261202-bbbb",
                  changed_on: "2026-12-08",
                  feedback: "味噌を少し減らしたい",
                  adjustments: null,
                },
              ]
            : [
                makeRow(),
                makeRow({ id: "20261202-bbbb", title: "豆腐の味噌汁", category: "soup" }),
              ];
      return new Response(JSON.stringify(body));
    });

    const recipes = await loadRecipes(fetchImpl);

    expect(recipes.map((recipe) => recipe.id)).toEqual(["20261201-aaaa", "20261202-bbbb"]);
    expect(recipes[0].pairs).toEqual([
      {
        id: "20261202-bbbb",
        title: "豆腐の味噌汁",
        category: "soup",
        photoUrl: null,
        reason: "汁物を足すと献立になる",
      },
    ]);
    expect(recipes[1].changes).toEqual([
      { date: "2026-12-08", feedback: "味噌を少し減らしたい", adjustments: null },
    ]);
    expect(recipes[0].phases[1].ingredients[0].unit).toEqual(UNITS.tablespoon);
    const recipeUrl = String(
      fetchImpl.mock.calls.find(([url]) => String(url).includes("/recipes?"))![0],
    );
    expect(recipeUrl).toContain("recipe_tags(tags(kind,name,sort_order))");
    expect(recipeUrl).toContain("nutrition");
    expect(recipeUrl).toContain("order=created_at.desc");
    const changeUrl = String(
      fetchImpl.mock.calls.find(([url]) => String(url).includes("/recipe_changes?"))![0],
    );
    expect(changeUrl).toContain("order=changed_on.desc,id.desc");
  });
});
