// 仕様: docs/specs/data.md#閲覧数
import { describe, expect, it, vi } from "vitest";
import type { Fetch } from "./supabase";
import { countRecipeView, DEVICE_ID_KEY, deviceId, loadViewCounts } from "./views";

function memoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    values,
  };
}

describe("deviceId", () => {
  it("覚えている ID があればそれを使う", () => {
    const storage = memoryStorage({ [DEVICE_ID_KEY]: "saved-id" });
    const makeId = vi.fn(() => "new-id");
    expect(deviceId(storage, makeId)).toBe("saved-id");
    expect(makeId).not.toHaveBeenCalled();
  });

  it("なければ作って覚える", () => {
    const storage = memoryStorage();
    expect(deviceId(storage, () => "new-id")).toBe("new-id");
    expect(storage.values.get(DEVICE_ID_KEY)).toBe("new-id");
  });

  it("作り方を渡さなければ UUID を作る", () => {
    expect(deviceId(memoryStorage())).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("countRecipeView", () => {
  it("閲覧数の関数を呼び、足したあとの回数を返す", async () => {
    const fetchImpl = vi.fn<Fetch>(async () => new Response("4"));
    await expect(countRecipeView("20261201-aaaa", "device", fetchImpl)).resolves.toBe(4);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toMatch(/\/rest\/v1\/rpc\/count_recipe_view$/);
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toEqual({
      p_recipe_id: "20261201-aaaa",
      p_device_id: "device",
    });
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
