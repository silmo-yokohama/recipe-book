// 仕様: docs/specs/data.md#edge-function-の呼び方
// Claude Duet の会話から呼ぶ Edge Function に共通の部分。合い言葉の確かめ、返事の形、失敗の扱い、動く場所の変数の読み方。
// Supabase の Edge Function は npm の部品を使わず、関数のフォルダーの index.ts と共通の _shared/ のファイルだけを読む。Node のテストからも読める。

export class BadRequestError extends Error {}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Supabase につなぐのに要るもの。テストでは fetch を差し替える */
export type SupabaseEnv = {
  supabaseUrl: string;
  /** Supabase の秘密の鍵。合い言葉の確かめなどに使う */
  secretKey: string;
  fetch: typeof fetch;
};

/** 新しい形の鍵（sb_secret_）は apikey だけで送り、古い形の鍵は Authorization にも入れる */
export function supabaseHeaders(secretKey: string): Record<string, string> {
  return secretKey.startsWith("sb_secret_")
    ? { apikey: secretKey }
    : { apikey: secretKey, Authorization: `Bearer ${secretKey}` };
}

/** 失敗した返事の、状態の番号と本文の頭 */
export async function failureDetail(response: Response): Promise<string> {
  return `${response.status}: ${(await response.text()).slice(0, 500)}`;
}

export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 呼び出しの合い言葉の決まり。データベースの確かめる関数と、合い言葉を載せるヘッダー */
export type TokenCheck = { rpc: string; header: string };

async function verifyToken(env: SupabaseEnv, rpc: string, token: string | null): Promise<boolean> {
  if (!token) return false;
  const response = await env.fetch(`${env.supabaseUrl}/rest/v1/rpc/${rpc}`, {
    method: "POST",
    headers: { ...supabaseHeaders(env.secretKey), "Content-Type": "application/json" },
    body: JSON.stringify({ p_token: token }),
  });
  if (!response.ok) throw new Error(`合い言葉を確かめられない（${await failureDetail(response)}）`);
  return (await response.json()) === true;
}

/**
 * 呼び出し 1 回の外側。POST だけを受け、合い言葉を確かめてから中身を渡す。
 * 中身が読めなければ 400、ほかの失敗は 500 を返す
 */
export async function guarded(
  request: Request,
  env: SupabaseEnv,
  check: TokenCheck,
  run: (body: unknown) => Promise<Response>,
): Promise<Response> {
  if (request.method !== "POST") return json(405, { error: "POST だけを受ける" });
  try {
    if (!(await verifyToken(env, check.rpc, request.headers.get(check.header)))) {
      return json(401, { error: "合い言葉が違う" });
    }
    return await run(await request.json().catch(() => null));
  } catch (error) {
    return json(error instanceof BadRequestError ? 400 : 500, { error: errorMessage(error) });
  }
}

/** Supabase の秘密の鍵を、動く場所の変数から読む。新しい形を先に見る */
export function secretKeyFrom(get: (name: string) => string | undefined): string {
  const keys = get("SUPABASE_SECRET_KEYS");
  if (keys) {
    const parsed: unknown = JSON.parse(keys);
    if (isRecord(parsed) && typeof parsed.default === "string") return parsed.default;
  }
  const legacy = get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  throw new Error("Supabase の秘密の鍵が動く場所にない");
}

/** 動く場所の変数から、Supabase につなぐのに要るものを組み立てる */
export function supabaseEnvFrom(get: (name: string) => string | undefined): SupabaseEnv {
  return { supabaseUrl: get("SUPABASE_URL") ?? "", secretKey: secretKeyFrom(get), fetch };
}

type DenoLike = {
  serve: (handler: (request: Request) => Promise<Response>) => void;
  env: { get: (name: string) => string | undefined };
};

/** Deno（Supabase の Edge Function）で動くときだけ、呼び出しを受け始める。Node のテストでは何もしない */
export function serveOnDeno(
  handlerFor: (
    get: (name: string) => string | undefined,
  ) => (request: Request) => Promise<Response>,
): void {
  const deno = (globalThis as { Deno?: DenoLike }).Deno;
  if (deno === undefined) return;
  deno.serve(handlerFor((name) => deno.env.get(name)));
}
