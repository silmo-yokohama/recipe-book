// 仕様: docs/specs/data.md#閲覧数
// 画面の中から閲覧数を記録し、よく見る順のために読む。ブラウザで動く。
import type { ViewCounts } from "@/domain/list";
import type { Tables } from "./database.types";
import { requestSupabase, type Fetch } from "./supabase";

/** 端末の ID を覚えておく場所の名前 */
export const DEVICE_ID_KEY = "recipe-book:device-id";

/** 端末の ID を返す。まだなければ作って覚える。同じ端末からの閲覧を 1 日 1 回に絞るのに使う */
export function deviceId(
  storage: Pick<Storage, "getItem" | "setItem">,
  makeId: () => string = () => crypto.randomUUID(),
): string {
  const saved = storage.getItem(DEVICE_ID_KEY);
  if (saved) return saved;
  const id = makeId();
  storage.setItem(DEVICE_ID_KEY, id);
  return id;
}

/** 閲覧数を 1 足し、足したあとの回数を返す。同じ端末からは日本時間で 1 日 1 回だけ数える */
export async function countRecipeView(
  recipeId: string,
  device: string,
  fetchImpl: Fetch = fetch,
): Promise<number> {
  const count = await requestSupabase(
    "rpc/count_recipe_view",
    { method: "POST", body: { p_recipe_id: recipeId, p_device_id: device } },
    fetchImpl,
  );
  return count as number;
}

/** 全レシピの閲覧数（全端末の合計）を読む。よく見る順を選んだときだけ呼ぶ */
export async function loadViewCounts(fetchImpl: Fetch = fetch): Promise<ViewCounts> {
  const rows = (await requestSupabase(
    "recipe_view_counts?select=recipe_id,view_count",
    {},
    fetchImpl,
  )) as Pick<Tables<"recipe_view_counts">, "recipe_id" | "view_count">[];
  return Object.fromEntries(rows.map((row) => [row.recipe_id, row.view_count]));
}
