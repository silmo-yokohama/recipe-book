// 仕様: docs/specs/data.md#動画を読む
// YouTube の料理動画からレシピの材料を集める Edge Function。Claude Duet の会話から、データベースの private.call_recipe_video を通して呼ぶ。
// - 概要欄とコメントは YouTube Data API から原文のまま取る。概要欄がレシピの正本
// - 音声と画面は Gemini に聞かせ、手順、コツ、概要欄との違い、自信のないところを書き出させる。こちらは聞き取りで、原文ではない
// どちらも課金のない無料のプロジェクトのキー（GOOGLE_FREE_API_KEY）で呼ぶ。写真の前払いのキーは使わない。
// npm の部品は使わない。合い言葉の確かめなどの共通の部分は ../_shared/edge.ts にある。

import {
  BadRequestError,
  type SupabaseEnv,
  errorMessage,
  failureDetail,
  guarded,
  isRecord,
  json,
  secretKeyFrom,
  serveOnDeno,
} from "../_shared/edge.ts";

/** 無料の枠で動画を読めるモデル */
export const GEMINI_MODEL = "gemini-3.8-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const YOUTUBE_API = "https://www.googleapis.com/youtube/v3";
/** 取るコメントの数。評価の高い順に、最初の 1 ページだけ読む */
export const MAX_COMMENTS = 20;

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);

export type Video = {
  id: string;
  /** 出典として残す URL。追跡用の文字を落とし、ショートはショートの形のままにする */
  sourceUrl: string;
};

function videoId(value: string | null | undefined): string {
  if (!value || !VIDEO_ID.test(value)) throw new BadRequestError("動画の ID が読めない");
  return value;
}

/** 渡されたリンクから動画を決める。YouTube の動画のリンクのほかは受けない */
export function parseVideoUrl(value: unknown): Video {
  if (typeof value !== "string" || value.trim() === "") {
    throw new BadRequestError("url が空か、文でない");
  }
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new BadRequestError("url が読めない");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new BadRequestError("url が http か https でない");
  }
  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split("/").filter((segment) => segment !== "");

  if (host === "youtu.be") {
    const id = videoId(segments[0]);
    return { id, sourceUrl: `https://www.youtube.com/watch?v=${id}` };
  }
  if (YOUTUBE_HOSTS.has(host)) {
    if (segments[0] === "watch") {
      const id = videoId(url.searchParams.get("v"));
      return { id, sourceUrl: `https://www.youtube.com/watch?v=${id}` };
    }
    if (segments[0] === "shorts") {
      const id = videoId(segments[1]);
      return { id, sourceUrl: `https://www.youtube.com/shorts/${id}` };
    }
  }
  throw new BadRequestError("YouTube の動画のリンクでない");
}

/** 呼び出しの中身を確かめて、動画を返す */
export function parseRequest(body: unknown): Video {
  if (!isRecord(body)) throw new BadRequestError("中身が JSON のオブジェクトでない");
  return parseVideoUrl(body.url);
}

export type Details = {
  title: string;
  channel: string;
  channelId: string;
  publishedAt: string;
  /** 概要欄の文。原文のまま */
  description: string;
};

export type Comment = {
  /** コメントの文。原文のまま。書いた人の名前は持たない */
  text: string;
  /** 動画を出した人のコメントか */
  byCreator: boolean;
  likes: number;
  replies: number;
};

export type Listening = {
  /** Gemini が音声と画面から書き出した文。聞き取りで、原文ではない */
  text: string;
  usage: unknown;
};

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function count(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** YouTube Data API の videos の返事から、動画の情報を取り出す。動画がなければ止める */
export function extractDetails(response: unknown): Details {
  const items = isRecord(response) && Array.isArray(response.items) ? response.items : [];
  const snippet = isRecord(items[0]) ? items[0].snippet : undefined;
  if (!isRecord(snippet)) {
    throw new Error("動画が見つからない。公開されていないか、消された動画かもしれない");
  }
  return {
    title: text(snippet.title),
    channel: text(snippet.channelTitle),
    channelId: text(snippet.channelId),
    publishedAt: text(snippet.publishedAt),
    description: text(snippet.description),
  };
}

/** YouTube Data API の commentThreads の返事から、コメントを取り出す */
export function extractComments(response: unknown, channelId: string): Comment[] {
  const items = isRecord(response) && Array.isArray(response.items) ? response.items : [];
  return items.flatMap((item) => {
    const thread = isRecord(item) ? item.snippet : undefined;
    const top = isRecord(thread) ? thread.topLevelComment : undefined;
    const snippet = isRecord(top) ? top.snippet : undefined;
    if (!isRecord(thread) || !isRecord(snippet)) return [];
    const author = isRecord(snippet.authorChannelId) ? snippet.authorChannelId.value : undefined;
    return [
      {
        text: text(snippet.textOriginal) || text(snippet.textDisplay),
        byCreator: channelId !== "" && author === channelId,
        likes: count(snippet.likeCount),
        replies: count(thread.totalReplyCount),
      },
    ];
  });
}

/** Gemini の返事から、書き出した文を取り出す。文がなければ理由を付けて止める */
export function extractListening(response: unknown): Listening {
  const candidates =
    isRecord(response) && Array.isArray(response.candidates) ? response.candidates : [];
  const content = isRecord(candidates[0]) ? candidates[0].content : undefined;
  const parts = isRecord(content) && Array.isArray(content.parts) ? content.parts : [];
  const written = parts
    .filter((part) => isRecord(part) && part.thought !== true)
    .map((part) => (isRecord(part) ? text(part.text) : ""))
    .join("")
    .trim();
  if (written === "") {
    const reason = isRecord(candidates[0]) ? text(candidates[0].finishReason) : "";
    throw new Error(`Gemini の返事に文がない${reason ? `（${reason}）` : ""}`);
  }
  return { text: written, usage: isRecord(response) ? (response.usageMetadata ?? null) : null };
}

/** Gemini への頼み。概要欄を正本として渡し、音声と画面でしか分からないことだけを書かせる */
export function listeningPrompt(description: string): string {
  return [
    "これは料理のレシピの動画です。動画の音声と画面から、作り方に関わることを日本語で書き出してください。",
    "下に概要欄の文を付けます。レシピの正本は概要欄です。概要欄を写さず、音声と画面で分かることだけを書いてください。",
    "",
    "次の 4 つの見出しで、箇条書きにしてください。",
    "## 手順",
    "話している順に書く。概要欄の手順と同じなら「概要欄と同じ」とだけ書く",
    "## コツと補足",
    "火加減、時間、見た目の目安、代わりの材料、言い添えたことなど、概要欄にないもの",
    "## 概要欄と違うところ",
    "音声や画面の分量、材料、手順が、概要欄と違うところ。なければ「なし」",
    "## 自信のないところ",
    "聞き取れなかったところや、自信のないところ。なければ「なし」",
    "",
    "話していないこと、映っていないことを推測で補わないでください。宣伝やチャンネル登録のお願いは書かないでください。",
    "",
    "概要欄:",
    '"""',
    description.trim() === "" ? "（空）" : description,
    '"""',
  ].join("\n");
}

/** 動く場所から受け取るもの。テストでは差し替える */
export type Env = SupabaseEnv & {
  /** 課金のない無料のプロジェクトのキー。YouTube Data API と Gemini の両方に使う */
  googleApiKey: string;
};

function googleHeaders(env: Env): Record<string, string> {
  return { "x-goog-api-key": env.googleApiKey };
}

async function youtube(env: Env, resource: string, params: Record<string, string>) {
  const query = new URLSearchParams(params).toString();
  const response = await env.fetch(`${YOUTUBE_API}/${resource}?${query}`, {
    headers: googleHeaders(env),
  });
  if (!response.ok) throw new Error(`YouTube から読めなかった（${await failureDetail(response)}）`);
  return response.json();
}

async function readDetails(env: Env, video: Video): Promise<Details> {
  return extractDetails(await youtube(env, "videos", { part: "snippet", id: video.id }));
}

async function readComments(env: Env, video: Video, channelId: string): Promise<Comment[]> {
  const response = await youtube(env, "commentThreads", {
    part: "snippet",
    videoId: video.id,
    order: "relevance",
    maxResults: String(MAX_COMMENTS),
    textFormat: "plainText",
  });
  return extractComments(response, channelId);
}

async function listen(env: Env, video: Video, description: string): Promise<Listening> {
  const response = await env.fetch(GEMINI_URL, {
    method: "POST",
    headers: { ...googleHeaders(env), "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            { file_data: { file_uri: `https://www.youtube.com/watch?v=${video.id}` } },
            { text: listeningPrompt(description) },
          ],
        },
      ],
      generationConfig: { temperature: 0.2 },
    }),
  });
  if (!response.ok) throw new Error(`Gemini が読めなかった（${await failureDetail(response)}）`);
  return extractListening(await response.json());
}

/**
 * 動画 1 本を読む。概要欄が読めなければそこで止める（正本がないため）。
 * コメントと聞き取りは、片方が読めなくても、読めたほうと理由を返す
 */
async function read(env: Env, video: Video) {
  const details = await readDetails(env, video);
  const [comments, listening] = await Promise.allSettled([
    readComments(env, video, details.channelId),
    listen(env, video, details.description),
  ]);
  const errors: string[] = [];
  if (comments.status === "rejected") errors.push(`コメント: ${errorMessage(comments.reason)}`);
  if (listening.status === "rejected") errors.push(`聞き取り: ${errorMessage(listening.reason)}`);
  return {
    video,
    details,
    comments: comments.status === "fulfilled" ? comments.value : null,
    listening: listening.status === "fulfilled" ? listening.value : null,
    errors,
  };
}

/** 呼び出し 1 回を受けて、返事を返す */
export async function handle(request: Request, env: Env): Promise<Response> {
  return guarded(
    request,
    env,
    { rpc: "verify_recipe_video_token", header: "x-recipe-video-token" },
    async (raw) => {
      const video = parseRequest(raw);
      if (env.googleApiKey === "") throw new Error("無料のキー GOOGLE_FREE_API_KEY が入っていない");
      try {
        return json(200, await read(env, video));
      } catch (error) {
        return json(502, { video, error: `概要欄: ${errorMessage(error)}` });
      }
    },
  );
}

serveOnDeno(
  (get) => (request) =>
    handle(request, {
      supabaseUrl: get("SUPABASE_URL") ?? "",
      secretKey: secretKeyFrom(get),
      googleApiKey: get("GOOGLE_FREE_API_KEY") ?? "",
      fetch,
    }),
);
