// 仕様: docs/specs/data.md#材料と手順の形
// ビルドのときに Supabase からレシピと単位を読み、中身を確かめて画面の形に直す。
// おかしなデータがあれば理由を付けて止め、ビルドを失敗させる。
import type { Category } from "@/domain/categories";
import type {
  Ingredient,
  Phase,
  Recipe,
  SourceChange,
  Spoon,
  SpoonScale,
  Step,
  Unit,
} from "@/domain/recipe";
import { parseStepText } from "@/domain/steps";
import type { Json, Tables } from "./database.types";
import { requestSupabase, type Fetch } from "./supabase";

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
  | "created_at"
  | "updated_at"
  | "phases"
  | "changes_from_source"
> & { recipe_tags: { tags: Pick<Tables<"tags">, "name" | "sort_order"> }[] };

const UNIT_COLUMNS = "code,scalable,placement,amount_style,teaspoons";
const RECIPE_COLUMNS = [
  "id",
  "title",
  "summary",
  "category",
  "source_url",
  "main_foods",
  "is_favorite",
  "created_at",
  "updated_at",
  "phases",
  "changes_from_source",
  "recipe_tags(tags(name,sort_order))",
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

function toStep(value: Json, where: string, ingredientNumbers: ReadonlySet<number>): Step {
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
  return { text: value.text, tip: toTip(value.tip, where) };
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
    return { stage: phase.stage, name: phase.name, ingredients, rawSteps: phase.steps, where };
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

  return phases.map(({ stage, name, ingredients, rawSteps, where }) => ({
    stage,
    name,
    ingredients,
    steps: rawSteps.map((step, index) => toStep(step, `${where}.steps[${index}]`, numbers)),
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

function toSourceUrl(value: string | null, recipeId: string): string | null {
  if (value === null) return null;
  if (!URL.canParse(value) || !["http:", "https:"].includes(new URL(value).protocol)) {
    throw new RecipeDataError(recipeId, `出典の URL が読めない: ${value}`);
  }
  return value;
}

/** レシピの行を確かめて、画面の形に直す */
export function toRecipe(row: RecipeRow, units: ReadonlyMap<string, Unit>): Recipe {
  // データベースのカテゴリーが画面の表にないと、ここで型のエラーになる
  const category: Category = row.category;
  const tags = row.recipe_tags
    .map(({ tags: tag }) => tag)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
    .map((tag) => tag.name);

  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    category,
    sourceUrl: toSourceUrl(row.source_url, row.id),
    mainFoods: row.main_foods,
    tags,
    isFavorite: row.is_favorite,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    phases: toPhases(row.phases, row.id, units),
    changesFromSource: toSourceChanges(row.changes_from_source, row.id),
  };
}

/** 全部のレシピを、新しい順に読む。ビルドのときにだけ呼ぶ */
export async function loadRecipes(fetchImpl: Fetch = fetch): Promise<Recipe[]> {
  const [unitRows, recipeRows] = await Promise.all([
    requestSupabase(`units?select=${UNIT_COLUMNS}`, {}, fetchImpl) as Promise<UnitRow[]>,
    requestSupabase(
      `recipes?select=${RECIPE_COLUMNS}&order=created_at.desc`,
      {},
      fetchImpl,
    ) as Promise<RecipeRow[]>,
  ]);
  const units = toUnits(unitRows);
  return recipeRows.map((row) => toRecipe(row, units));
}
