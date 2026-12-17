// 仕様: docs/specs/data.md#材料と手順の形
// ビルドのときに Supabase からレシピと単位、合わせやすい料理の組、変更履歴を読み、中身を確かめて画面の形に直す。
// おかしなデータがあれば理由を付けて止め、ビルドを失敗させる。
import type { Category } from "@/domain/categories";
import { isIsoDate } from "@/domain/dates";
import {
  HEAT_LEVELS,
  NUTRIENT_KEYS,
  type FlowSegment,
  type HeatLevel,
  type Ingredient,
  type Nutrition,
  type PairedRecipe,
  type Phase,
  type Recipe,
  type RecipeChange,
  type SourceChange,
  type Spoon,
  type SpoonScale,
  type Step,
  type StepDiagram,
  type Unit,
} from "@/domain/recipe";
import { parseStepText } from "@/domain/steps";
import { sanitizeSvg, SvgError } from "@/domain/svg";
import { byTagOrder, type Tag } from "@/domain/tags";
import type { Json, Tables } from "./database.types";
import { requestSupabase, SUPABASE_URL, type Fetch } from "./supabase";

type PairRow = Pick<Tables<"recipe_pairs">, "recipe_a" | "recipe_b" | "reason">;

type ChangeRow = Pick<
  Tables<"recipe_changes">,
  "recipe_id" | "changed_on" | "feedback" | "adjustments"
>;

type UnitRow = Pick<
  Tables<"units">,
  "code" | "scalable" | "placement" | "amount_style" | "teaspoons"
>;

type RecipeRow = Pick<
  Tables<"recipes">,
  | "id"
  | "title"
  | "summary"
  | "category"
  | "source_url"
  | "main_foods"
  | "is_favorite"
  | "photo_path"
  | "created_at"
  | "updated_at"
  | "phases"
  | "changes_from_source"
  | "nutrition"
> & { recipe_tags: { tags: Pick<Tables<"tags">, "kind" | "name" | "sort_order"> }[] };

const UNIT_COLUMNS = "code,scalable,placement,amount_style,teaspoons";
const PAIR_COLUMNS = "recipe_a,recipe_b,reason";
const CHANGE_COLUMNS = "recipe_id,changed_on,feedback,adjustments";
const RECIPE_COLUMNS = [
  "id",
  "title",
  "summary",
  "category",
  "source_url",
  "main_foods",
  "is_favorite",
  "photo_path",
  "created_at",
  "updated_at",
  "phases",
  "changes_from_source",
  "nutrition",
  "recipe_tags(tags(kind,name,sort_order))",
].join(",");

/** データが決まりに合わないときのエラー。どのレシピのどこかを名前に含める */
export class RecipeDataError extends Error {
  constructor(where: string, problem: string) {
    super(`レシピのデータが決まりに合いません（${where}）: ${problem}`);
    this.name = "RecipeDataError";
  }
}

type JsonObject = { [key: string]: Json | undefined };

function isObject(value: Json | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: Json | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isNullableNumber(value: Json | undefined): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function toPlacement({ code, placement }: UnitRow): Unit["placement"] {
  if (placement === "before" || placement === "after") return placement;
  throw new RecipeDataError(
    `単位 ${code}`,
    `placement が before でも after でもない: ${placement}`,
  );
}

function toAmountStyle({ code, amount_style: amountStyle }: UnitRow): Unit["amountStyle"] {
  if (amountStyle === "fraction" || amountStyle === "decimal") return amountStyle;
  throw new RecipeDataError(
    `単位 ${code}`,
    `amount_style が fraction でも decimal でもない: ${amountStyle}`,
  );
}

/**
 * teaspoons を持つ単位（大さじと小さじ）から、大小 2 つのさじを決める。
 * 持つ単位は 0 か 2 つで、大きいさじは小さいさじの整数倍でなければならない
 */
function toSpoons(rows: readonly UnitRow[]): { large: Spoon; small: Spoon } | null {
  const spoons = rows
    .filter((row) => row.teaspoons !== null)
    .map((row): Spoon => {
      if (!row.scalable) {
        throw new RecipeDataError(`単位 ${row.code}`, "teaspoons があるのに掛け算しない単位");
      }
      return { code: row.code, placement: toPlacement(row), teaspoons: Number(row.teaspoons) };
    })
    .sort((a, b) => a.teaspoons - b.teaspoons);

  if (spoons.length === 0) return null;
  const [small, large] = spoons;
  const ratio = spoons.length === 2 ? large.teaspoons / small.teaspoons : 0;
  if (!Number.isInteger(ratio) || ratio < 2) {
    throw new RecipeDataError(
      "units",
      `teaspoons は大小 2 つのさじにだけ入れ、大きいほうを小さいほうの 2 倍以上の整数倍にする: ${spoons
        .map(({ code, teaspoons }) => `${code}=${teaspoons}`)
        .join(", ")}`,
    );
  }
  return { large, small };
}

/** 単位の行を確かめて画面の形に直し、単位の名前で引けるようにする */
export function toUnits(rows: readonly UnitRow[]): Map<string, Unit> {
  const spoons = toSpoons(rows);
  return new Map(
    rows.map((row) => {
      const spoon: SpoonScale | null =
        spoons && row.teaspoons !== null ? { teaspoons: Number(row.teaspoons), ...spoons } : null;
      const unit: Unit = {
        code: row.code,
        scalable: row.scalable,
        placement: toPlacement(row),
        amountStyle: toAmountStyle(row),
        spoon,
      };
      return [row.code, unit];
    }),
  );
}

function toIngredient(value: Json, where: string, units: ReadonlyMap<string, Unit>): Ingredient {
  if (!isObject(value)) throw new RecipeDataError(where, "材料が形になっていない");
  const { no, name, amount, amountMax, unit: unitCode, note } = value;

  if (typeof no !== "number" || !Number.isInteger(no) || no < 1) {
    throw new RecipeDataError(where, `番号（no）が 1 以上の整数でない: ${JSON.stringify(no)}`);
  }
  if (!isNonEmptyString(name)) throw new RecipeDataError(where, "名前（name）がない");
  if (!isNullableNumber(amount) || !isNullableNumber(amountMax)) {
    throw new RecipeDataError(where, "分量（amount、amountMax）が数でも null でもない");
  }
  if (note !== undefined && note !== null && typeof note !== "string") {
    throw new RecipeDataError(where, "補足（note）が文字でも null でもない");
  }
  const unit = typeof unitCode === "string" ? units.get(unitCode) : undefined;
  if (!unit) throw new RecipeDataError(where, `単位が units にない: ${JSON.stringify(unitCode)}`);

  if (unit.scalable) {
    if (amount === null || amount <= 0) {
      throw new RecipeDataError(where, `単位 ${unit.code} なのに分量が 0 より大きくない`);
    }
    if (amountMax !== null && amountMax <= amount) {
      throw new RecipeDataError(where, "範囲の大きいほう（amountMax）が小さいほう以下");
    }
  } else if (amount !== null || amountMax !== null) {
    throw new RecipeDataError(where, `掛け算しない単位 ${unit.code} なのに分量がある`);
  }

  return { no, name, amount, amountMax, unit, note: note ?? null };
}

function toFlowSegments(value: Json | undefined, where: string): FlowSegment[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new RecipeDataError(where, "流れの図の区間（segments）が 1 つもない");
  }
  return value.map((segment, index) => {
    if (
      !isObject(segment) ||
      !isNonEmptyString(segment.label) ||
      typeof segment.minutes !== "number" ||
      !Number.isFinite(segment.minutes) ||
      segment.minutes <= 0
    ) {
      throw new RecipeDataError(
        `${where}.segments[${index}]`,
        "区間の名前（label）と 0 より大きい分数（minutes）がそろっていない",
      );
    }
    return { label: segment.label, minutes: segment.minutes };
  });
}

function isHeatLevel(value: Json | undefined): value is HeatLevel {
  return (HEAT_LEVELS as readonly Json[]).includes(value ?? null);
}

/** 手順の図解を確かめる。idPrefix は自由な図の印の名前に付ける、図ごとに違う文字 */
function toDiagram(value: Json | undefined, where: string, idPrefix: string): StepDiagram | null {
  if (value === undefined || value === null) return null;
  const at = `${where}.diagram`;
  if (!isObject(value) || !isObject(value.content) || !isNonEmptyString(value.caption)) {
    throw new RecipeDataError(at, "図解の中身（content）か一言（caption）がない");
  }
  const { kind, content, caption } = value;
  switch (kind) {
    case "cut":
      if (!isNonEmptyString(content.food) || !isNonEmptyString(content.name)) {
        throw new RecipeDataError(at, "切り方の図に、食材（food）と切り方（name）がそろっていない");
      }
      return { kind, food: content.food, name: content.name, caption };
    case "heat":
      if (!isHeatLevel(content.level)) {
        throw new RecipeDataError(
          at,
          `火加減（level）が ${HEAT_LEVELS.join("、")} のどれでもない: ${JSON.stringify(content.level)}`,
        );
      }
      return { kind, level: content.level, caption };
    case "flow":
      return { kind, segments: toFlowSegments(content.segments, at), caption };
    case "free": {
      if (!isNonEmptyString(content.svg)) throw new RecipeDataError(at, "自由な図の SVG がない");
      try {
        return { kind, svg: sanitizeSvg(content.svg, idPrefix), caption };
      } catch (error) {
        if (error instanceof SvgError)
          throw new RecipeDataError(at, `自由な図の SVG: ${error.message}`);
        throw error;
      }
    }
    default:
      throw new RecipeDataError(at, `図解の種類（kind）が読めない: ${JSON.stringify(kind)}`);
  }
}

function toStep(
  value: Json,
  where: string,
  ingredientNumbers: ReadonlySet<number>,
  diagramId: string,
): Step {
  if (!isObject(value) || !isNonEmptyString(value.text)) {
    throw new RecipeDataError(where, "手順の文（text）がない");
  }
  for (const part of parseStepText(value.text)) {
    if (part.kind === "ingredient" && !ingredientNumbers.has(part.no)) {
      throw new RecipeDataError(where, `ない材料の番号を指している: {${part.no}}`);
    }
    if (part.kind === "text" && /[{}]/.test(part.text)) {
      throw new RecipeDataError(where, `読めない差し込みがある: ${part.text}`);
    }
  }
  return {
    text: value.text,
    tip: toTip(value.tip, where),
    diagram: toDiagram(value.diagram, where, diagramId),
  };
}

function toTip(value: Json | undefined, where: string): string | null {
  if (value === undefined || value === null) return null;
  if (!isNonEmptyString(value)) {
    throw new RecipeDataError(where, "補足（tip）が文になっていない");
  }
  if (/[{}]/.test(value)) {
    throw new RecipeDataError(where, `補足には材料を差し込めない: ${value}`);
  }
  return value;
}

function toPhases(value: Json, recipeId: string, units: ReadonlyMap<string, Unit>): Phase[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new RecipeDataError(recipeId, "材料と手順（phases）が 1 つもない");
  }
  const phases = value.map((phase, phaseIndex) => {
    const where = `${recipeId} の phases[${phaseIndex}]`;
    if (!isObject(phase) || !isNonEmptyString(phase.name)) {
      throw new RecipeDataError(where, "フェーズの名前（name）がない");
    }
    if (!isNonEmptyString(phase.stage)) {
      throw new RecipeDataError(where, "大きな区切り（stage）がない");
    }
    if (!Array.isArray(phase.ingredients) || !Array.isArray(phase.steps)) {
      throw new RecipeDataError(where, "材料（ingredients）か手順（steps）が並びになっていない");
    }
    const ingredients = phase.ingredients.map((ingredient, index) =>
      toIngredient(ingredient, `${where}.ingredients[${index}]`, units),
    );
    return {
      stage: phase.stage,
      name: phase.name,
      ingredients,
      rawSteps: phase.steps,
      where,
      phaseIndex,
    };
  });

  // 同じ大きな区切りは続けて並べる（画面がまとめて 1 つの見出しにするため）
  const closedStages = new Set<string>();
  phases.forEach(({ stage, where }, index) => {
    const previous = phases[index - 1]?.stage;
    if (previous !== undefined && previous !== stage) closedStages.add(previous);
    if (closedStages.has(stage)) {
      throw new RecipeDataError(where, `大きな区切り「${stage}」が離れて並んでいる`);
    }
  });

  // 手順は前後のフェーズの材料も指せるので、番号は全フェーズの材料を集めてから確かめる
  const numbers = new Set<number>();
  for (const { ingredients, where } of phases) {
    for (const ingredient of ingredients) {
      if (numbers.has(ingredient.no)) {
        throw new RecipeDataError(where, `材料の番号が重なっている: ${ingredient.no}`);
      }
      numbers.add(ingredient.no);
    }
  }

  return phases.map(({ stage, name, ingredients, rawSteps, where, phaseIndex }) => ({
    stage,
    name,
    ingredients,
    steps: rawSteps.map((step, index) =>
      toStep(step, `${where}.steps[${index}]`, numbers, `fig-${recipeId}-${phaseIndex}-${index}`),
    ),
  }));
}

function toSourceChanges(value: Json, recipeId: string): SourceChange[] {
  if (!Array.isArray(value)) {
    throw new RecipeDataError(recipeId, "元から変えたところ（changes_from_source）が並びでない");
  }
  return value.map((change, index) => {
    if (!isObject(change) || !isNonEmptyString(change.what) || !isNonEmptyString(change.why)) {
      throw new RecipeDataError(
        `${recipeId} の changes_from_source[${index}]`,
        "何を（what）と理由（why）がそろっていない",
      );
    }
    return { what: change.what, why: change.why };
  });
}

function toNutrition(value: Json, recipeId: string): Nutrition | null {
  if (value === null) return null;
  const where = `${recipeId} の nutrition`;
  if (!isObject(value) || !isObject(value.perServing)) {
    throw new RecipeDataError(where, "1 人分の量（perServing）がない");
  }
  const { perServing } = value;
  const amounts = Object.fromEntries(
    NUTRIENT_KEYS.map((key) => {
      const amount = perServing[key];
      if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) {
        throw new RecipeDataError(where, `${key} が 0 以上の数でない: ${JSON.stringify(amount)}`);
      }
      return [key, amount];
    }),
  ) as Nutrition["perServing"];
  return {
    perServing: amounts,
    summary: optionalText(value.summary, where, "まとめ（summary）"),
    advice: optionalText(value.advice, where, "補うひとこと（advice）"),
  };
}

/** なくてもよい文。ないか null なら null、あれば空でない文であること */
function optionalText(value: Json | undefined, where: string, name: string): string | null {
  if (value === undefined || value === null) return null;
  if (!isNonEmptyString(value)) throw new RecipeDataError(where, `${name}が文でも null でもない`);
  return value;
}

function toSourceUrl(value: string | null, recipeId: string): string | null {
  if (value === null) return null;
  if (!URL.canParse(value) || !["http:", "https:"].includes(new URL(value).protocol)) {
    throw new RecipeDataError(recipeId, `出典の URL が読めない: ${value}`);
  }
  return value;
}

/** 写真を置く Storage のバケット。正本は docs/specs/data.md#写真 */
const PHOTO_BUCKET = "recipe-photos";

/**
 * Storage の写真の場所から、公開の URL を作る。
 * 場所の形（そのレシピの ID のフォルダーの中の画像）はデータベースの決まりが守る
 */
export function photoUrl(path: string): string {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${SUPABASE_URL}/storage/v1/object/public/${PHOTO_BUCKET}/${encoded}`;
}

/** レシピの行を確かめて、画面の形に直す */
export function toRecipe(row: RecipeRow, units: ReadonlyMap<string, Unit>): Recipe {
  // データベースのカテゴリーが画面の表にないと、ここで型のエラーになる
  const category: Category = row.category;
  // データベースのタグの種類が画面の表にないと、ここで型のエラーになる
  const tags = row.recipe_tags
    .map(({ tags: tag }): Tag => ({ kind: tag.kind, name: tag.name, sortOrder: tag.sort_order }))
    .sort(byTagOrder);

  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    category,
    sourceUrl: toSourceUrl(row.source_url, row.id),
    mainFoods: row.main_foods,
    tags,
    isFavorite: row.is_favorite,
    photoUrl: row.photo_path === null ? null : photoUrl(row.photo_path),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    phases: toPhases(row.phases, row.id, units),
    changesFromSource: toSourceChanges(row.changes_from_source, row.id),
    nutrition: toNutrition(row.nutrition, row.id),
    pairs: [],
    changes: [],
  };
}

/**
 * 合わせやすい料理の組を、両方のレシピに相手として持たせる。
 * 相手は recipes の並び（新しい順）にそろえる
 */
export function withPairs(recipes: readonly Recipe[], pairRows: readonly PairRow[]): Recipe[] {
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const reasons = new Map<string, Map<string, string>>();
  const addPartner = (id: string, partnerId: string, reason: string) => {
    const partners = reasons.get(id) ?? new Map<string, string>();
    partners.set(partnerId, reason);
    reasons.set(id, partners);
  };
  for (const { recipe_a: a, recipe_b: b, reason } of pairRows) {
    const where = `recipe_pairs の ${a} と ${b}`;
    if (!byId.has(a) || !byId.has(b)) throw new RecipeDataError(where, "レシピがない");
    if (!isNonEmptyString(reason)) throw new RecipeDataError(where, "理由（reason）がない");
    addPartner(a, b, reason);
    addPartner(b, a, reason);
  }

  return recipes.map((recipe) => {
    const partners = reasons.get(recipe.id);
    if (!partners) return recipe;
    const pairs: PairedRecipe[] = recipes
      .filter((partner) => partners.has(partner.id))
      .map(({ id, title, category }) => ({ id, title, category, reason: partners.get(id)! }));
    return { ...recipe, pairs };
  });
}

function toChangeText(value: string | null, where: string, name: string): string | null {
  if (value === null) return null;
  if (!isNonEmptyString(value)) throw new RecipeDataError(where, `${name}が空の文`);
  return value;
}

/**
 * 変更履歴を、それぞれのレシピに持たせる。
 * 行は新しい順（日付の新しい順、同じ日なら後から足したほうが先）で渡す
 */
export function withChanges(
  recipes: readonly Recipe[],
  changeRows: readonly ChangeRow[],
): Recipe[] {
  const changes = new Map<string, RecipeChange[]>();
  for (const row of changeRows) {
    const where = `recipe_changes の ${row.recipe_id} の ${row.changed_on}`;
    if (!recipes.some((recipe) => recipe.id === row.recipe_id)) {
      throw new RecipeDataError(where, "レシピがない");
    }
    if (!isIsoDate(row.changed_on)) {
      throw new RecipeDataError(where, "日付（changed_on）の形が違う");
    }
    const feedback = toChangeText(row.feedback, where, "感想（feedback）");
    const adjustments = toChangeText(row.adjustments, where, "調整（adjustments）");
    if (feedback === null && adjustments === null) {
      throw new RecipeDataError(where, "感想（feedback）も調整（adjustments）もない");
    }
    const list = changes.get(row.recipe_id) ?? [];
    list.push({ date: row.changed_on, feedback, adjustments });
    changes.set(row.recipe_id, list);
  }
  return recipes.map((recipe) => {
    const list = changes.get(recipe.id);
    return list ? { ...recipe, changes: list } : recipe;
  });
}

/** 全部のレシピを、新しい順に読む。ビルドのときにだけ呼ぶ */
export async function loadRecipes(fetchImpl: Fetch = fetch): Promise<Recipe[]> {
  const [unitRows, recipeRows, pairRows, changeRows] = await Promise.all([
    requestSupabase(`units?select=${UNIT_COLUMNS}`, {}, fetchImpl) as Promise<UnitRow[]>,
    requestSupabase(
      `recipes?select=${RECIPE_COLUMNS}&order=created_at.desc`,
      {},
      fetchImpl,
    ) as Promise<RecipeRow[]>,
    requestSupabase(`recipe_pairs?select=${PAIR_COLUMNS}`, {}, fetchImpl) as Promise<PairRow[]>,
    requestSupabase(
      `recipe_changes?select=${CHANGE_COLUMNS}&order=changed_on.desc,id.desc`,
      {},
      fetchImpl,
    ) as Promise<ChangeRow[]>,
  ]);
  const units = toUnits(unitRows);
  return withChanges(
    withPairs(
      recipeRows.map((row) => toRecipe(row, units)),
      pairRows,
    ),
    changeRows,
  );
}
