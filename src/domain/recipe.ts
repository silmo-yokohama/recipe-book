// 仕様: docs/specs/data.md#材料と手順の形
// 画面が使うレシピの形。Supabase の行の形ではなく、読み出しの層が確かめて直したあとの形。
import type { Category } from "./categories";
import type { Tag } from "./tags";

/** 単位と、その単位での分量の書き方。正本は Supabase の units テーブル */
export type Unit = {
  code: string;
  /** false なら分量を持たず、人前の掛け算をしない（少々、適量 など） */
  scalable: boolean;
  /** 分量を単位の前に書く（大さじ1）か、後ろに書く（300g）か */
  placement: "before" | "after";
  /** 分量を分数で出す（1と1/2）か、小数で出す（2.5）か */
  amountStyle: "fraction" | "decimal";
  /** 大さじと小さじだけが持つ。分量を小さじで計算して、大さじと小さじに分けて出すため */
  spoon: SpoonScale | null;
};

/** 大さじや小さじのような、さじの単位 */
export type Spoon = {
  code: string;
  placement: Unit["placement"];
  /** 小さじ何杯分か。大さじは 3、小さじは 1 */
  teaspoons: number;
};

/** さじの単位が分量を出すときに使う、自分の大きさと大小 2 つのさじ */
export type SpoonScale = {
  /** この単位が小さじ何杯分か */
  teaspoons: number;
  large: Spoon;
  small: Spoon;
};

export type Ingredient = {
  /** レシピ全体で重ならない番号。手順の {3} がこの番号を指す */
  no: number;
  name: string;
  /** 2 人分の分量。範囲があるときは小さいほう。掛け算しない単位では null */
  amount: number | null;
  /** 範囲があるときの大きいほう */
  amountMax: number | null;
  unit: Unit;
  note: string | null;
};

/** 火加減の図に出せる火の強さ。弱い順 */
export const HEAT_LEVELS = ["弱火", "弱めの中火", "中火", "強めの中火", "強火"] as const;

export type HeatLevel = (typeof HEAT_LEVELS)[number];

/** 流れの図の 1 区間 */
export type FlowSegment = {
  label: string;
  /** かかる分数（0 より大きい） */
  minutes: number;
};

/** 手順の図解。caption は図の下に出す一言 */
export type StepDiagram =
  | { kind: "cut"; food: string; name: string; caption: string }
  | { kind: "heat"; level: HeatLevel; caption: string }
  | { kind: "flow"; segments: FlowSegment[]; caption: string }
  /** svg は読み出しの層で安全な形に整えたもの */
  | { kind: "free"; svg: string; caption: string };

export type Step = {
  /** {3} や {3:name} で材料を差し込む文。作業だけを短く書く */
  text: string;
  /** 理由やコツなどの補足。吹き出しで出す。なければ null */
  tip: string | null;
  /** 図解。なければ null */
  diagram: StepDiagram | null;
};

/** 小さな区切り。1 つの作業のまとまり（ブライン液につける、下味を付ける など） */
export type Phase = {
  /** 属する大きな区切り（下ごしらえ、調理、盛り付け など）。同じ区切りのフェーズは続けて並ぶ */
  stage: string;
  name: string;
  ingredients: Ingredient[];
  steps: Step[];
};

export type SourceChange = {
  what: string;
  why: string;
};

/** 栄養の概算の項目。正本は Supabase の recipes.nutrition の perServing のキー */
export const NUTRIENT_KEYS = [
  "energyKcal",
  "proteinG",
  "fatG",
  "carbohydrateG",
  "fiberG",
  "saltG",
  "vitaminAUg",
  "vitaminDUg",
  "vitaminEMg",
  "vitaminKUg",
  "vitaminB1Mg",
  "vitaminB2Mg",
  "niacinMg",
  "vitaminB6Mg",
  "vitaminB12Ug",
  "folateUg",
  "vitaminCMg",
  "potassiumMg",
  "calciumMg",
  "magnesiumMg",
  "ironMg",
  "zincMg",
] as const;

export type NutrientKey = (typeof NUTRIENT_KEYS)[number];

/** AI による栄養の概算 */
export type Nutrition = {
  /** 1 人分の量。単位はキーの終わり（Kcal、G、Mg、Ug）のとおり */
  perServing: Record<NutrientKey, number>;
  /** その料理 1 品の栄養の総評。なければ null */
  summary: string | null;
  /** 足りない栄養を、ほかの料理や食材で補うひとこと。なければ null */
  advice: string | null;
};

/** 変更履歴の 1 件。作った感想と調整の、少なくともどちらかがある */
export type RecipeChange = {
  /** 日付（YYYY-MM-DD、日本時間） */
  date: string;
  /** 作った感想。なければ null */
  feedback: string | null;
  /** どこをどう調整したか。なければ null */
  adjustments: string | null;
};

/** 合わせやすい料理の相手 */
export type PairedRecipe = {
  id: string;
  title: string;
  category: Category;
  /** AI が描いた料理の写真の URL。なければ null */
  photoUrl: string | null;
  /** 合わせやすい理由 */
  reason: string;
};

export type Recipe = {
  id: string;
  title: string;
  summary: string | null;
  category: Category;
  sourceUrl: string | null;
  mainFoods: string[];
  /** 並びはタグの表の順 */
  tags: Tag[];
  isFavorite: boolean;
  /** AI が描いた料理の写真の URL。なければ null */
  photoUrl: string | null;
  /** 登録した日時（ISO 8601） */
  createdAt: string;
  /** 中身を変えた日時（ISO 8601） */
  updatedAt: string;
  phases: Phase[];
  changesFromSource: SourceChange[];
  /** 栄養の概算。なければ null */
  nutrition: Nutrition | null;
  /** 合わせやすい料理。相手の新しい順 */
  pairs: PairedRecipe[];
  /** 変更履歴。新しい順 */
  changes: RecipeChange[];
};
