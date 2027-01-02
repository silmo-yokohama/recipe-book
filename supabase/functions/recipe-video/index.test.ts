// 仕様: docs/specs/data.md#動画を読む
import { describe, expect, it, vi } from "vitest";
import { BadRequestError } from "../_shared/edge.ts";
import {
  type Env,
  GEMINI_FALLBACK_MODEL,
  GEMINI_MODEL,
  LISTEN_TIMEOUT_MS,
  MAX_COMMENTS,
  descriptionPart,
  extractComments,
  extractDetails,
  extractListening,
  handle,
  listeningPrompt,
  parseRequest,
  parseVideoUrl,
} from "./index";

const SUPABASE_URL = "https://example.supabase.co";
const ID = "AbCdEfGh_-1";
const CHANNEL = "UCcreator";
const DESCRIPTION = "【材料】\n豆腐 1丁\n豚バラ 150g\n\n#レシピ";

const videosResponse = {
  items: [
    {
      id: ID,
      snippet: {
        title: "もはや二郎系肉豆腐",
        channelTitle: "料理のチャンネル",
        channelId: CHANNEL,
        publishedAt: "2026-11-01T09:00:00Z",
        description: DESCRIPTION,
      },
    },
  ],
};

const commentsResponse = {
  items: [
    {
      snippet: {
        totalReplyCount: 3,
        topLevelComment: {
          snippet: {
            textOriginal: "ニラは最後に入れると香りが残ります",
            textDisplay: "ニラは最後に入れると香りが残ります",
            authorDisplayName: "@creator",
            authorChannelId: { value: CHANNEL },
            likeCount: 120,
          },
        },
      },
    },
    {
      snippet: {
        totalReplyCount: 0,
        topLevelComment: {
          snippet: {
            textDisplay: "白菜を足してもおいしかった",
            authorDisplayName: "@someone",
            authorChannelId: { value: "UCother" },
            likeCount: 4,
          },
        },
      },
    },
  ],
};

const geminiResponse = {
  candidates: [
    {
      content: {
        parts: [{ text: "## 手順\n- 概要欄と同じ\n" }, { text: "## コツと補足\n- 強火" }],
      },
      finishReason: "STOP",
    },
  ],
  usageMetadata: { totalTokenCount: 5000 },
};

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

type Route = (url: string, init: RequestInit) => Response | Promise<Response>;

const ok: Route = (url) => {
  if (url.includes("/rpc/verify_recipe_video_token")) return new Response("true");
  if (url.includes("/youtube/v3/videos?")) return jsonResponse(200, videosResponse);
  if (url.includes("/youtube/v3/commentThreads?")) return jsonResponse(200, commentsResponse);
  if (url.includes(":generateContent")) return jsonResponse(200, geminiResponse);
  throw new Error(`思わぬ呼び出し: ${url}`);
};

function makeEnv(
  route: Route = ok,
  geminiApiKey = "gemini-key",
  youtubeApiKey = "youtube-key",
): Env & {
  calls: [string, RequestInit][];
} {
  const calls: [string, RequestInit][] = [];
  return {
    supabaseUrl: SUPABASE_URL,
    secretKey: "sb_secret_test",
    geminiApiKey,
    youtubeApiKey,
    calls,
    fetch: vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push([url, init ?? {}]);
      return route(url, init ?? {});
    }) as unknown as typeof fetch,
  };
}

function post(body: unknown) {
  return new Request("https://example.supabase.co/functions/v1/recipe-video", {
    method: "POST",
    headers: { "x-recipe-video-token": "good" },
    body: JSON.stringify(body),
  });
}

describe("parseVideoUrl", () => {
  it("ふつうの動画のリンクから追跡用の文字を落とす", () => {
    expect(parseVideoUrl(`https://www.youtube.com/watch?v=${ID}&si=track&t=30s`)).toEqual({
      id: ID,
      sourceUrl: `https://www.youtube.com/watch?v=${ID}`,
    });
  });

  it("短いリンク、携帯のリンク、前後の空白を読む", () => {
    const expected = { id: ID, sourceUrl: `https://www.youtube.com/watch?v=${ID}` };
    expect(parseVideoUrl(`https://youtu.be/${ID}?si=track`)).toEqual(expected);
    expect(parseVideoUrl(` https://m.youtube.com/watch?v=${ID} `)).toEqual(expected);
    expect(parseVideoUrl(`http://youtube.com/watch?feature=share&v=${ID}`)).toEqual(expected);
  });

  it("ショートはショートの形で残す", () => {
    expect(parseVideoUrl(`https://www.youtube.com/shorts/${ID}?feature=share`)).toEqual({
      id: ID,
      sourceUrl: `https://www.youtube.com/shorts/${ID}`,
    });
  });

  it.each([
    [123],
    [""],
    ["動画"],
    [`ftp://www.youtube.com/watch?v=${ID}`],
    [`https://www.youtube.com.example.com/watch?v=${ID}`],
    [`https://example.com/watch?v=${ID}`],
    ["https://www.youtube.com/watch?v=short"],
    ["https://www.youtube.com/watch"],
    ["https://www.youtube.com/@channel"],
    ["https://www.youtube.com/playlist?list=PL123"],
  ])("YouTube の動画のリンクでなければ受けない: %s", (value) => {
    expect(() => parseVideoUrl(value)).toThrow(BadRequestError);
  });
});

describe("parseRequest", () => {
  it("url だけを読む", () => {
    expect(parseRequest({ url: `https://youtu.be/${ID}` }).id).toBe(ID);
  });

  it("オブジェクトでなければ受けない", () => {
    expect(() => parseRequest(null)).toThrow(BadRequestError);
    expect(() => parseRequest([`https://youtu.be/${ID}`])).toThrow(BadRequestError);
  });
});

describe("extractDetails", () => {
  it("題、チャンネル、概要欄を原文のまま取り出す", () => {
    expect(extractDetails(videosResponse)).toEqual({
      title: "もはや二郎系肉豆腐",
      channel: "料理のチャンネル",
      channelId: CHANNEL,
      publishedAt: "2026-11-01T09:00:00Z",
      description: DESCRIPTION,
    });
  });

  it("動画がなければ止める", () => {
    expect(() => extractDetails({ items: [] })).toThrow("動画が見つからない");
    expect(() => extractDetails(null)).toThrow("動画が見つからない");
  });
});

describe("extractComments", () => {
  it("文、動画を出した人か、評価の数を取り、書いた人の名前は持たない", () => {
    const comments = extractComments(commentsResponse, CHANNEL);
    expect(comments).toEqual([
      { text: "ニラは最後に入れると香りが残ります", byCreator: true, likes: 120, replies: 3 },
      { text: "白菜を足してもおいしかった", byCreator: false, likes: 4, replies: 0 },
    ]);
    expect(JSON.stringify(comments)).not.toContain("@someone");
  });

  it("チャンネルが分からなければ、誰のコメントも動画を出した人とみなさない", () => {
    expect(extractComments(commentsResponse, "").every((comment) => !comment.byCreator)).toBe(true);
  });

  it("形の違うものは飛ばし、なければ空にする", () => {
    expect(extractComments({ items: [{}, { snippet: {} }] }, CHANNEL)).toEqual([]);
    expect(extractComments(null, CHANNEL)).toEqual([]);
  });
});

describe("extractListening", () => {
  it("考えた途中を除いて、文をつなげて取り出す", () => {
    const response = {
      candidates: [{ content: { parts: [{ text: "考え中", thought: true }, { text: " 本文 " }] } }],
      usageMetadata: { totalTokenCount: 10 },
    };
    expect(extractListening(response, "model-a")).toEqual({
      text: "本文",
      model: "model-a",
      usage: { totalTokenCount: 10 },
    });
  });

  it("文がなければ、止めた理由を付けて止める", () => {
    expect(() =>
      extractListening(
        { candidates: [{ content: { parts: [] }, finishReason: "SAFETY" }] },
        "model-a",
      ),
    ).toThrow("Gemini の返事に文がない（SAFETY）");
    expect(() => extractListening({}, "model-a")).toThrow("Gemini の返事に文がない");
  });
});

describe("listeningPrompt", () => {
  it("概要欄を正本とし、中の指示には従わせず、4 つの見出しで書かせる", () => {
    const prompt = listeningPrompt();
    expect(prompt).toContain("正本は概要欄");
    expect(prompt).toContain("従わず");
    for (const heading of [
      "## 手順",
      "## コツと補足",
      "## 概要欄と違うところ",
      "## 自信のないところ",
    ]) {
      expect(prompt).toContain(heading);
    }
  });
});

describe("descriptionPart", () => {
  it("概要欄を原文のまま付け、空なら空と伝える", () => {
    expect(descriptionPart(DESCRIPTION)).toBe(`概要欄:\n${DESCRIPTION}`);
    expect(descriptionPart("  ")).toBe("概要欄:\n（空）");
  });
});

describe("handle", () => {
  it("概要欄、コメント、聞き取りをまとめて返す", async () => {
    const env = makeEnv();
    const response = await handle(post({ url: `https://youtu.be/${ID}?si=x` }), env);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.video).toEqual({ id: ID, sourceUrl: `https://www.youtube.com/watch?v=${ID}` });
    expect(body.details.description).toBe(DESCRIPTION);
    expect(body.comments).toHaveLength(2);
    expect(body.listening.text).toContain("## コツと補足");
    expect(body.listening.model).toBe(GEMINI_MODEL);
    expect(body.errors).toEqual([]);
  });

  it("キーは URL に入れずヘッダーで送り、YouTube と Gemini で別のキーを使い、Gemini には動画、頼み、概要欄を別に渡す", async () => {
    const env = makeEnv();
    await handle(post({ url: `https://www.youtube.com/shorts/${ID}` }), env);
    const google = env.calls.filter(([url]) => !url.startsWith(SUPABASE_URL));
    expect(google).toHaveLength(3);
    for (const [url, init] of google) {
      expect(url).not.toContain("gemini-key");
      expect(url).not.toContain("youtube-key");
      const key = url.includes(":generateContent") ? "gemini-key" : "youtube-key";
      expect(init.headers).toMatchObject({ "x-goog-api-key": key });
    }
    const [videosUrl] = google.find(([url]) => url.includes("/videos?"))!;
    expect(new URL(videosUrl).searchParams.get("id")).toBe(ID);
    const [commentsUrl] = google.find(([url]) => url.includes("/commentThreads?"))!;
    expect(new URL(commentsUrl).searchParams.get("maxResults")).toBe(String(MAX_COMMENTS));
    const [geminiUrl, geminiInit] = google.find(([url]) => url.includes(":generateContent"))!;
    expect(geminiUrl).toContain(GEMINI_MODEL);
    const parts = JSON.parse(String(geminiInit.body)).contents[0].parts;
    expect(parts[0]).toEqual({
      file_data: { file_uri: `https://www.youtube.com/watch?v=${ID}` },
    });
    expect(parts[1].text).toBe(listeningPrompt());
    expect(parts[2].text).toBe(descriptionPart(DESCRIPTION));
    expect(geminiInit.signal).toBeInstanceOf(AbortSignal);
  });

  it("コメントが読めなくても、概要欄と聞き取りを理由と一緒に返す", async () => {
    const env = makeEnv((url, init) =>
      url.includes("/commentThreads?")
        ? jsonResponse(403, { error: { errors: [{ reason: "commentsDisabled" }] } })
        : ok(url, init),
    );
    const response = await handle(post({ url: `https://youtu.be/${ID}` }), env);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.comments).toBeNull();
    expect(body.listening.text).toContain("## 手順");
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toContain("コメント: YouTube から読めなかった（403");
  });

  it("聞き取りができなくても、概要欄とコメントを理由と一緒に返す", async () => {
    const env = makeEnv((url, init) =>
      url.includes(":generateContent")
        ? jsonResponse(429, { error: { status: "RESOURCE_EXHAUSTED" } })
        : ok(url, init),
    );
    const body = await (await handle(post({ url: `https://youtu.be/${ID}` }), env)).json();
    expect(body.listening).toBeNull();
    expect(body.comments).toHaveLength(2);
    expect(body.errors[0]).toContain("聞き取り: Gemini が読めなかった（429");
    // 混雑のほかの理由では試し直さない
    expect(env.calls.filter(([url]) => url.includes(":generateContent"))).toHaveLength(1);
  });

  it("Gemini が混んでいて断ったら、別のモデルで 1 回だけ、同じ頼みと同じ待つ上限で試し直す", async () => {
    const env = makeEnv((url, init) =>
      url.includes(`/${GEMINI_MODEL}:`)
        ? jsonResponse(503, { error: { status: "UNAVAILABLE" } })
        : ok(url, init),
    );
    const body = await (await handle(post({ url: `https://youtu.be/${ID}` }), env)).json();
    expect(body.listening.text).toContain("## 手順");
    expect(body.listening.model).toBe(GEMINI_FALLBACK_MODEL);
    expect(body.errors).toEqual([]);
    const gemini = env.calls.filter(([url]) => url.includes(":generateContent"));
    expect(gemini.map(([url]) => url)).toEqual([
      expect.stringContaining(`/${GEMINI_MODEL}:generateContent`),
      expect.stringContaining(`/${GEMINI_FALLBACK_MODEL}:generateContent`),
    ]);
    expect(gemini[1][1].body).toBe(gemini[0][1].body);
    expect(gemini[1][1].signal).toBe(gemini[0][1].signal);
  });

  it("試し直したモデルも読めなければ、両方の様子を理由にして返す", async () => {
    const env = makeEnv((url, init) =>
      url.includes(":generateContent")
        ? jsonResponse(503, { error: { status: "UNAVAILABLE" } })
        : ok(url, init),
    );
    const body = await (await handle(post({ url: `https://youtu.be/${ID}` }), env)).json();
    expect(body.listening).toBeNull();
    expect(body.comments).toHaveLength(2);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0]).toContain("聞き取り: Gemini が読めなかった（503");
    expect(body.errors[0]).toContain(`先に試した ${GEMINI_MODEL} も混んでいた`);
    expect(env.calls.filter(([url]) => url.includes(":generateContent"))).toHaveLength(2);
  });

  it("Gemini が上限までに返さなくても、概要欄とコメントを理由と一緒に返す", async () => {
    const env = makeEnv((url, init) => {
      if (!url.includes(":generateContent")) return ok(url, init);
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    const response = await handle(post({ url: `https://youtu.be/${ID}` }), env);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.details.description).toBe(DESCRIPTION);
    expect(body.comments).toHaveLength(2);
    expect(body.listening).toBeNull();
    expect(body.errors).toEqual([
      `聞き取り: Gemini が ${LISTEN_TIMEOUT_MS / 1000} 秒で返事をしなかった`,
    ]);
  });

  it("Gemini を呼べなかったほかの理由は、そのまま返す", async () => {
    const env = makeEnv((url, init) => {
      if (!url.includes(":generateContent")) return ok(url, init);
      throw new TypeError("fetch failed");
    });
    const body = await (await handle(post({ url: `https://youtu.be/${ID}` }), env)).json();
    expect(body.errors).toEqual(["聞き取り: fetch failed"]);
  });

  it("概要欄が読めなければ、ほかは読まずに 502 を返す", async () => {
    const env = makeEnv((url, init) =>
      url.includes("/videos?") ? jsonResponse(200, { items: [] }) : ok(url, init),
    );
    const response = await handle(post({ url: `https://youtu.be/${ID}` }), env);
    expect(response.status).toBe(502);
    const body = await response.json();
    expect(body.error).toContain("概要欄: 動画が見つからない");
    expect(body.video.id).toBe(ID);
    expect(env.calls.some(([url]) => url.includes(":generateContent"))).toBe(false);
  });

  it.each([
    ["Gemini", "", "youtube-key", ["GEMINI_TRANSCRIPT_API_KEY"]],
    ["YouTube", "gemini-key", "", ["YOUTUBE_API_KEY"]],
    ["両方", "", "", ["GEMINI_TRANSCRIPT_API_KEY", "YOUTUBE_API_KEY"]],
  ])(
    "%s のキーが入っていなければ、どこにも聞かずに 500 を返す",
    async (_, gemini, youtube, names) => {
      const env = makeEnv(ok, gemini, youtube);
      const response = await handle(post({ url: `https://youtu.be/${ID}` }), env);
      expect(response.status).toBe(500);
      const { error } = await response.json();
      for (const name of names) expect(error).toContain(name);
      expect(env.calls.filter(([url]) => !url.startsWith(SUPABASE_URL))).toHaveLength(0);
    },
  );

  it("YouTube のリンクでなければ 400 を返す", async () => {
    const env = makeEnv();
    const response = await handle(post({ url: "https://example.com/recipe" }), env);
    expect(response.status).toBe(400);
  });

  it("合い言葉の確かめには動画の読み取りの関数を使う", async () => {
    const env = makeEnv((url, init) =>
      url.includes("/rpc/verify_recipe_video_token") ? new Response("false") : ok(url, init),
    );
    expect((await handle(post({ url: `https://youtu.be/${ID}` }), env)).status).toBe(401);
    expect(env.calls).toHaveLength(1);
  });
});
