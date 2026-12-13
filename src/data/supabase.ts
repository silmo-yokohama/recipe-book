// 仕様: docs/specs/architecture.md#supabase-とのつなぎ方
// Supabase の接続先と公開用の鍵を置く、ただ 1 つのファイル。
// 公開用の鍵（publishable key）は公開してよい種類の鍵で、読む決まり（RLS）と閲覧数の関数しか使えない。
// 書き込みの鍵はここにも、ほかのどこにも置かない。

export const SUPABASE_URL = "https://qvleoaszrtkjofslfkwg.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_19u8P3dj4hHvtRZ0oQ5Jsw_UPLEKwdx";

/** テストで差し替えられるように、fetch を外から渡せるようにする */
export type Fetch = typeof fetch;

/** Supabase の REST（PostgREST）を呼ぶ。うまくいかなければ理由を付けて止める */
export async function requestSupabase(
  path: string,
  init: { method?: "GET" | "POST"; body?: unknown } = {},
  fetchImpl: Fetch = fetch,
): Promise<unknown> {
  const response = await fetchImpl(`${SUPABASE_URL}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Accept: "application/json",
      ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Supabase の呼び出しに失敗しました（${response.status}）: ${path}: ${detail}`);
  }
  return response.json();
}
