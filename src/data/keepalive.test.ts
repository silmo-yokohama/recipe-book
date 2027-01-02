// 仕様: docs/operations/runbook.md#supabase-を止めない
import { describe, expect, it, vi } from "vitest";
import { keepSupabaseAwake } from "./keepalive";
import type { Fetch } from "./supabase";

describe("keepSupabaseAwake", () => {
  it("レシピのテーブルを 1 件だけ読む", async () => {
    const fetchImpl = vi.fn<Fetch>(async () => new Response('[{"id":"20261201-aaaa"}]'));
    await keepSupabaseAwake(fetchImpl);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toMatch(/\/rest\/v1\/recipes\?select=id&limit=1$/);
    expect(init?.method).toBe("GET");
  });

  it("レシピが 0 件でも成功で終わる", async () => {
    const fetchImpl = vi.fn<Fetch>(async () => new Response("[]"));
    await expect(keepSupabaseAwake(fetchImpl)).resolves.toBeUndefined();
  });

  it("読めなかったら止まる（Vercel の記録に失敗として残る）", async () => {
    const fetchImpl = vi.fn<Fetch>(async () => new Response("paused", { status: 540 }));
    await expect(keepSupabaseAwake(fetchImpl)).rejects.toThrow("540");
  });
});
