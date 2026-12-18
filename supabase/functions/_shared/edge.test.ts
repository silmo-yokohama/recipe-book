// 仕様: docs/specs/data.md#edge-function-の呼び方
import { describe, expect, it, vi } from "vitest";
import {
  BadRequestError,
  type SupabaseEnv,
  guarded,
  json,
  secretKeyFrom,
  supabaseEnvFrom,
} from "./edge.ts";

const SUPABASE_URL = "https://example.supabase.co";
const CHECK = { rpc: "verify_test_token", header: "x-test-token" };

function makeEnv(verified: Response | (() => Response)): SupabaseEnv & {
  calls: [string, RequestInit][];
} {
  const calls: [string, RequestInit][] = [];
  return {
    supabaseUrl: SUPABASE_URL,
    secretKey: "sb_secret_test",
    calls,
    fetch: vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push([String(input), init ?? {}]);
      return typeof verified === "function" ? verified() : verified.clone();
    }) as unknown as typeof fetch,
  };
}

function post(body: unknown, token: string | null = "good") {
  return new Request("https://example.supabase.co/functions/v1/test", {
    method: "POST",
    headers: token === null ? {} : { "x-test-token": token },
    body: JSON.stringify(body),
  });
}

describe("guarded", () => {
  it("合い言葉を決まった関数で確かめてから、中身を渡す", async () => {
    const env = makeEnv(new Response("true"));
    const run = vi.fn(async (body: unknown) => json(200, { got: body }));
    const response = await guarded(post({ a: 1 }), env, CHECK, run);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ got: { a: 1 } });
    const [url, init] = env.calls[0];
    expect(url).toBe(`${SUPABASE_URL}/rest/v1/rpc/verify_test_token`);
    expect(JSON.parse(String(init.body))).toEqual({ p_token: "good" });
    expect(init.headers).toEqual({ apikey: "sb_secret_test", "Content-Type": "application/json" });
  });

  it("合い言葉がない、または違えば、中身を見ずに 401 を返す", async () => {
    const run = vi.fn();
    const missing = makeEnv(new Response("true"));
    expect((await guarded(post({}, null), missing, CHECK, run)).status).toBe(401);
    expect(missing.calls).toHaveLength(0);
    expect((await guarded(post({}), makeEnv(new Response("false")), CHECK, run)).status).toBe(401);
    expect(run).not.toHaveBeenCalled();
  });

  it("合い言葉を確かめられなければ 500 を返す", async () => {
    const response = await guarded(
      post({}),
      makeEnv(new Response("down", { status: 503 })),
      CHECK,
      vi.fn(),
    );
    expect(response.status).toBe(500);
    expect((await response.json()).error).toContain("503: down");
  });

  it("中身が読めない失敗は 400、ほかの失敗は 500 を返す", async () => {
    const env = makeEnv(() => new Response("true"));
    const bad = await guarded(post({}), env, CHECK, async () => {
      throw new BadRequestError("読めない");
    });
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({ error: "読めない" });
    const broken = await guarded(post({}), env, CHECK, async () => {
      throw new Error("壊れた");
    });
    expect(broken.status).toBe(500);
  });

  it("JSON でない中身は null として渡す", async () => {
    const run = vi.fn(async (body: unknown) => json(200, { got: body }));
    const request = new Request("https://example.supabase.co/functions/v1/test", {
      method: "POST",
      headers: { "x-test-token": "good" },
      body: "not json",
    });
    const response = await guarded(request, makeEnv(new Response("true")), CHECK, run);
    expect(await response.json()).toEqual({ got: null });
  });

  it("POST 以外は受けない", async () => {
    const request = new Request("https://example.supabase.co/functions/v1/test");
    expect((await guarded(request, makeEnv(new Response("true")), CHECK, vi.fn())).status).toBe(
      405,
    );
  });
});

describe("secretKeyFrom", () => {
  it("新しい形の鍵を先に読み、なければ古い形の鍵を読む", () => {
    const env = (values: Record<string, string>) => (name: string) => values[name];
    expect(
      secretKeyFrom(
        env({
          SUPABASE_SECRET_KEYS: '{"default":"sb_secret_a"}',
          SUPABASE_SERVICE_ROLE_KEY: "old",
        }),
      ),
    ).toBe("sb_secret_a");
    expect(
      secretKeyFrom(env({ SUPABASE_SECRET_KEYS: "{}", SUPABASE_SERVICE_ROLE_KEY: "old" })),
    ).toBe("old");
    expect(() => secretKeyFrom(env({}))).toThrow("秘密の鍵が動く場所にない");
  });
});

describe("supabaseEnvFrom", () => {
  it("Supabase の住所と秘密の鍵を読み、なければ住所を空にする", () => {
    const values: Record<string, string> = {
      SUPABASE_URL: SUPABASE_URL,
      SUPABASE_SECRET_KEYS: '{"default":"sb_secret_a"}',
    };
    const env = supabaseEnvFrom((name) => values[name]);
    expect(env.supabaseUrl).toBe(SUPABASE_URL);
    expect(env.secretKey).toBe("sb_secret_a");
    expect(env.fetch).toBe(fetch);
    expect(
      supabaseEnvFrom((name) => (name === "SUPABASE_SERVICE_ROLE_KEY" ? "old" : undefined))
        .supabaseUrl,
    ).toBe("");
  });
});
