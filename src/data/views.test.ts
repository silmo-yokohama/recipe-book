// 仕様: docs/specs/data.md#閲覧数
import { describe, expect, it, vi } from "vitest";
import type { Fetch } from "./supabase";
import { countRecipeView, loadViewCounts } from "./views";

describe("countRecipeView", () => {
  it("閲覧数の関数をレシピの ID だけで呼び、足したあとの回数を返す", async () => {
    const fetchImpl = vi.fn<Fetch>(async () => new Response("4"));
    await expect(countRecipeView("20261201-aaaa", fetchImpl)).resolves.toBe(4);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toMatch(/\/rest\/v1\/rpc\/count_recipe_view$/);
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({ p_recipe_id: "20261201-aaaa" });
  });
});

describe("loadViewCounts", () => {
  it("レシピの ID ごとの回数にして返す", async () => {
    const fetchImpl = vi.fn<Fetch>(
      async () =>
        new Response(
          JSON.stringify([
            { recipe_id: "a", view_count: 3 },
            { recipe_id: "b", view_count: 1 },
          ]),
        ),
    );
    await expect(loadViewCounts(fetchImpl)).resolves.toEqual({ a: 3, b: 1 });
    expect(String(fetchImpl.mock.calls[0][0])).toContain(
      "recipe_view_counts?select=recipe_id,view_count",
    );
  });
});
