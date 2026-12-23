// 仕様: docs/operations/runbook.md#supabase-を止めない
// Vercel の決まった時刻の実行（vercel.json の schedules）が呼ぶ。呼び手は確かめていないので、読む以外のことを足さない。
import { keepSupabaseAwake } from "@/data/keepalive";

export async function POST(): Promise<Response> {
  await keepSupabaseAwake();
  return new Response(null, { status: 204 });
}
