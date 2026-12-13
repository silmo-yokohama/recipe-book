// 仕様: docs/specs/architecture.md#supabase-とのつなぎ方
import { describe, expect, it, vi } from "vitest";
import { requestSupabase, SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL, type Fetch } from "./supabase";

function fakeFetch(status: number, body: unknown) {
  return vi.fn<Fetch>(async () => new Response(JSON.stringify(body), { status }));
}

describe("requestSupabase", () => {
  it("公開用の鍵を付けて読む", async () => {
    const fetchImpl = fakeFetch(200, [{ code: "g" }]);
    await expect(requestSupabase("units?select=code", {}, fetchImpl)).resolves.toEqual([
      { code: "g" },
    ]);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(`${SUPABASE_URL}/rest/v1/units?select=code`);
    expect(init?.method).toBe("GET");
    expect(init?.headers).toEqual({ apikey: SUPABASE_PUBLISHABLE_KEY, Accept: "application/json" });
    expect(init?.body).toBeUndefined();
  });

  it("中身を渡すと JSON で送る", async () => {
    const fetchImpl = fakeFetch(200, 3);
    await requestSupabase("rpc/f", { method: "POST", body: { a: 1 } }, fetchImpl);
    const [, init] = fetchImpl.mock.calls[0];
    expect(init?.method).toBe("POST");
    expect(init?.headers).toMatchObject({ "Content-Type": "application/json" });
    expect(init?.body).toBe('{"a":1}');
  });

  it("失敗したら状態の番号と中身を付けて止める", async () => {
    const fetchImpl = fakeFetch(401, { message: "Invalid API key" });
    await expect(requestSupabase("units", {}, fetchImpl)).rejects.toThrow(
      /失敗しました（401）: units: .*Invalid API key/,
    );
  });
});
