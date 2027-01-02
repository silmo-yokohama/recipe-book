// 仕様: docs/operations/runbook.md#supabase-を止めない
// Supabase の無料プランが止まらないよう、データベースを軽く 1 回読む。
import { requestSupabase, type Fetch } from "./supabase";

/** レシピを 1 件だけ読む。読めなければ理由を付けて止める */
export async function keepSupabaseAwake(fetchImpl: Fetch = fetch): Promise<void> {
  await requestSupabase("recipes?select=id&limit=1", {}, fetchImpl);
}
