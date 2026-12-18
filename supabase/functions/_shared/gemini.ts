// 仕様: docs/specs/data.md#edge-function-の呼び方
// Gemini を呼ぶ Edge Function に共通の部分。呼び先の住所と、返事の使用量の取り出し。
// モデル名と、返事から文や画像を取り出すところは、関数ごとに違うので、それぞれの index.ts に置く。

import { isRecord } from "./edge.ts";

/** モデルの generateContent の住所。API の版はここだけで決める */
export function geminiUrl(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

/** 返事の使用量（usageMetadata）。なければ null */
export function geminiUsage(response: unknown): unknown {
  return isRecord(response) ? (response.usageMetadata ?? null) : null;
}
