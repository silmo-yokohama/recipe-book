// 仕様: docs/specs/data.md#写真
// 料理の写真を描く Edge Function。Claude Duet の会話から、データベースの private.call_recipe_photo を通して呼ぶ。
// - generate: Claude が料理ごとに丸ごと書いた指示文（1〜2 通り）を受け取り、Gemini（Nano Banana 3）で 1 通りにつき 1 枚描いて、Storage に置く。指示文の型は持たない
// - cleanup: そのレシピのフォルダーにある画像のうち、いま付いている 1 枚のほかを Storage から消す
// Supabase の Edge Function は 1 つのファイルで動かし、npm の部品は使わない。Node のテストからも読めるようにする。

export const BUCKET = "recipe-photos";
export const GEMINI_MODEL = "gemini-nano-banana-3";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

/** 1 つの指示文に入れてよい長さ。料理ごとの指示文は数百語に収まる */
const MAX_PROMPT_LENGTH = 6000;
/** 1 回に描く候補の数の上限 */
export const MAX_PROMPTS = 2;
const RECIPE_ID = /^[0-9]{8}-[0-9a-z]{4}$/;

export type PhotoRequest =
  | { action: "generate"; recipeId: string; prompts: string[] }
  | { action: "cleanup"; recipeId: string };

export class BadRequestError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function prompt(value: unknown, index: number): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new BadRequestError(`prompts[${index}] が空か、文でない`);
  }
  if (value.length > MAX_PROMPT_LENGTH) {
    throw new BadRequestError(`prompts[${index}] が長すぎる（${MAX_PROMPT_LENGTH} 字まで）`);
  }
  return value.trim();
}

function recipeId(value: unknown): string {
  if (typeof value !== "string" || !RECIPE_ID.test(value)) {
    throw new BadRequestError("recipeId が読めない");
  }
  return value;
}

/** 呼び出しの中身を確かめて、決まった形に直す */
export function parseRequest(body: unknown): PhotoRequest {
  if (!isRecord(body)) throw new BadRequestError("中身が JSON のオブジェクトでない");
  const id = recipeId(body.recipeId);

  if (body.action === "generate") {
    const prompts = body.prompts;
    if (!Array.isArray(prompts) || prompts.length === 0 || prompts.length > MAX_PROMPTS) {
      throw new BadRequestError(`prompts は 1〜${MAX_PROMPTS} 個の指示文の並び`);
    }
    return { action: "generate", recipeId: id, prompts: prompts.map(prompt) };
  }

  if (body.action === "cleanup") return { action: "cleanup", recipeId: id };

  throw new BadRequestError("action は generate か cleanup");
}

export type GeneratedImage = { mimeType: string; base64: string; usage: unknown };

/** Gemini の返事から、最後の画像を取り出す。画像がなければ理由を付けて止める */
export function extractImage(response: unknown): GeneratedImage {
  const candidates =
    isRecord(response) && Array.isArray(response.candidates) ? response.candidates : [];
  const parts = candidates.flatMap((candidate) => {
    const content = isRecord(candidate) ? candidate.content : undefined;
    return isRecord(content) && Array.isArray(content.parts) ? content.parts : [];
  });
  const images = parts
    .map((part) => (isRecord(part) ? (part.inlineData ?? part.inline_data) : undefined))
    .filter(
      (data): data is Record<string, unknown> =>
        isRecord(data) && typeof data.data === "string" && data.data !== "",
    );
  const image = images.at(-1);
  if (image === undefined) {
    const reason = candidates
      .map((candidate) => (isRecord(candidate) ? candidate.finishReason : undefined))
      .filter((value) => typeof value === "string")
      .join(", ");
    throw new Error(`Gemini の返事に画像がない${reason ? `（${reason}）` : ""}`);
  }
  const mimeType = image.mimeType ?? image.mime_type;
  return {
    mimeType: typeof mimeType === "string" ? mimeType : "image/png",
    base64: image.data as string,
    usage: isRecord(response) ? (response.usageMetadata ?? null) : null,
  };
}

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Storage での写真の場所。レシピの ID のフォルダーに、描いた時刻と番号で置く。
 * 形はデータベースの決まり recipes_photo_path_in_own_folder に合わせる
 */
export function photoPath(id: string, now: Date, index: number, mimeType: string): string {
  const extension = EXTENSIONS[mimeType];
  if (extension === undefined) throw new Error(`置けない画像の形: ${mimeType}`);
  const stamp = now.toISOString().replace(/\D/g, "").slice(0, 14);
  return `${id}/${stamp}-${index}.${extension}`;
}

export function publicUrl(supabaseUrl: string, path: string): string {
  return `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${path}`;
}

function decodeBase64(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** 動く場所から受け取るもの。テストでは差し替える */
export type Env = {
  supabaseUrl: string;
  /** Supabase の秘密の鍵。Storage への書き込みと、合い言葉の確かめに使う */
  secretKey: string;
  geminiApiKey: string;
  fetch: typeof fetch;
  now: () => Date;
};

/** 新しい形の鍵（sb_secret_）は apikey だけで送り、古い形の鍵は Authorization にも入れる */
function supabaseHeaders(secretKey: string): Record<string, string> {
  return secretKey.startsWith("sb_secret_")
    ? { apikey: secretKey }
    : { apikey: secretKey, Authorization: `Bearer ${secretKey}` };
}

async function failureDetail(response: Response): Promise<string> {
  return `${response.status}: ${(await response.text()).slice(0, 500)}`;
}

async function verifyToken(env: Env, token: string | null): Promise<boolean> {
  if (!token) return false;
  const response = await env.fetch(`${env.supabaseUrl}/rest/v1/rpc/verify_recipe_photo_token`, {
    method: "POST",
    headers: { ...supabaseHeaders(env.secretKey), "Content-Type": "application/json" },
    body: JSON.stringify({ p_token: token }),
  });
  if (!response.ok) throw new Error(`合い言葉を確かめられない（${await failureDetail(response)}）`);
  return (await response.json()) === true;
}

async function generateImage(env: Env, prompt: string): Promise<GeneratedImage> {
  const response = await env.fetch(GEMINI_URL, {
    method: "POST",
    headers: { "x-goog-api-key": env.geminiApiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ["IMAGE"],
        imageConfig: { aspectRatio: "4:3", imageSize: "1K" },
      },
    }),
  });
  if (!response.ok) throw new Error(`Gemini が描けなかった（${await failureDetail(response)}）`);
  return extractImage(await response.json());
}

async function upload(env: Env, path: string, image: GeneratedImage): Promise<void> {
  const response = await env.fetch(`${env.supabaseUrl}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: {
      ...supabaseHeaders(env.secretKey),
      "Content-Type": image.mimeType,
      "x-upsert": "false",
    },
    body: decodeBase64(image.base64),
  });
  if (!response.ok) throw new Error(`Storage に置けなかった（${await failureDetail(response)}）`);
}

async function generate(env: Env, id: string, prompts: string[]) {
  const now = env.now();
  const results = await Promise.allSettled(
    prompts.map(async (text, index) => {
      const image = await generateImage(env, text);
      const path = photoPath(id, now, index + 1, image.mimeType);
      await upload(env, path, image);
      return { path, url: publicUrl(env.supabaseUrl, path), usage: image.usage };
    }),
  );
  return {
    candidates: results.flatMap((result) => (result.status === "fulfilled" ? [result.value] : [])),
    errors: results.flatMap((result) =>
      result.status === "rejected"
        ? [String(result.reason instanceof Error ? result.reason.message : result.reason)]
        : [],
    ),
  };
}

/** いまそのレシピに付いている写真の場所。付いていなければ null */
async function attachedPhoto(env: Env, id: string): Promise<string | null> {
  const response = await env.fetch(
    `${env.supabaseUrl}/rest/v1/recipes?id=eq.${id}&select=photo_path`,
    { headers: supabaseHeaders(env.secretKey) },
  );
  if (!response.ok) throw new Error(`レシピを読めなかった（${await failureDetail(response)}）`);
  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || rows.length === 0) throw new BadRequestError(`レシピがない: ${id}`);
  const path = isRecord(rows[0]) ? rows[0].photo_path : null;
  return typeof path === "string" ? path : null;
}

/** そのレシピのフォルダーにある画像の場所の一覧 */
async function photosInFolder(env: Env, id: string): Promise<string[]> {
  const response = await env.fetch(`${env.supabaseUrl}/storage/v1/object/list/${BUCKET}`, {
    method: "POST",
    headers: { ...supabaseHeaders(env.secretKey), "Content-Type": "application/json" },
    body: JSON.stringify({ prefix: `${id}/`, limit: 1000, offset: 0 }),
  });
  if (!response.ok)
    throw new Error(`Storage の一覧を読めなかった（${await failureDetail(response)}）`);
  const items: unknown = await response.json();
  if (!Array.isArray(items)) return [];
  // フォルダーは id が null で返るので、ファイルだけにする
  return items.flatMap((item) =>
    isRecord(item) && typeof item.name === "string" && item.id !== null
      ? [`${id}/${item.name}`]
      : [],
  );
}

/** いま付いている 1 枚を残して、そのレシピのフォルダーの画像を消す。写真がなければ全部消す */
async function cleanup(env: Env, id: string) {
  const keep = await attachedPhoto(env, id);
  const paths = (await photosInFolder(env, id)).filter((path) => path !== keep);
  if (paths.length > 0) {
    const response = await env.fetch(`${env.supabaseUrl}/storage/v1/object/${BUCKET}`, {
      method: "DELETE",
      headers: { ...supabaseHeaders(env.secretKey), "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: paths }),
    });
    if (!response.ok)
      throw new Error(`Storage から消せなかった（${await failureDetail(response)}）`);
  }
  return { kept: keep, removed: paths };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** 呼び出し 1 回を受けて、返事を返す */
export async function handle(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json(405, { error: "POST だけを受ける" });
  try {
    if (!(await verifyToken(env, request.headers.get("x-recipe-photo-token")))) {
      return json(401, { error: "合い言葉が違う" });
    }
    const body = parseRequest(await request.json().catch(() => null));
    if (body.action === "cleanup") return json(200, await cleanup(env, body.recipeId));
    const result = await generate(env, body.recipeId, body.prompts);
    return json(result.candidates.length > 0 ? 200 : 502, result);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return json(error instanceof BadRequestError ? 400 : 500, { error: message });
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

type DenoLike = {
  serve: (handler: (request: Request) => Promise<Response>) => void;
  env: { get: (name: string) => string | undefined };
};

const deno = (globalThis as { Deno?: DenoLike }).Deno;
if (deno !== undefined) {
  const get = (name: string) => deno.env.get(name);
  deno.serve((request) =>
    handle(request, {
      supabaseUrl: get("SUPABASE_URL") ?? "",
      secretKey: secretKeyFrom(get),
      geminiApiKey: get("GEMINI_API_KEY") ?? "",
      fetch,
      now: () => new Date(),
    }),
  );
}
