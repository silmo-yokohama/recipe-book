// 仕様: docs/operations/runbook.md#supabase-を止めない
// Vercel の決まった時刻の実行（vercel.json の schedules）が呼ぶ。足してよいことは仕様の節のとおり。
import { keepSupabaseAwake } from "@/data/keepalive";

export async function POST(): Promise<Response> {
  await keepSupabaseAwake();
  return new Response(null, { status: 204 });
}
