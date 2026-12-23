// 仕様: docs/operations/runbook.md#supabase-を止めない
// Vercel の決まった時刻の実行（vercel.json の schedules）だけが呼ぶ。外からは開けない。
import { keepSupabaseAwake } from "@/data/keepalive";

export async function POST(): Promise<Response> {
  await keepSupabaseAwake();
  return new Response(null, { status: 204 });
}
