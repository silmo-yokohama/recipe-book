// 仕様: docs/specs/data.md#写真
import { describe, expect, it, vi } from "vitest";
import {
  ANGLES,
  BadRequestError,
  buildPrompt,
  type Dish,
  type Env,
  extractImage,
  handle,
  parseRequest,
  photoPath,
  publicUrl,
  secretKeyFrom,
} from "./index";

const DISH: Dish = {
  nameEn: "pork ginger stir-fry",
  nameRomaji: "butano shogayaki",
  ingredients: "thin slices of pork glazed with ginger sauce, shredded cabbage",
  vessel: "a round white ceramic plate",
  plating: "the pork overlapping on one side, the cabbage piled on the other",
  hot: true,
  light: "warm early-evening light",
  table: "a light oak table",
};

const ID = "20261216-2zya";
const NOW = new Date("2026-12-17T03:04:05.678Z");
const SUPABASE_URL = "https://example.supabase.co";
const PNG_BASE64 = btoa("png-bytes");

function geminiResponse(data = PNG_BASE64, mimeType = "image/png") {
  return {
    candidates: [
      {
        content: { parts: [{ text: "thinking" }, { inlineData: { mimeType, data } }] },
        finishReason: "STOP",
      },
    ],
    usageMetadata: { totalTokenCount: 1300 },
  };
}

type Route = (url: string, init: RequestInit) => Response | Promise<Response>;

function makeEnv(
  route: Route,
  secretKey = "sb_secret_test",
): Env & { calls: [string, RequestInit][] } {
  const calls: [string, RequestInit][] = [];
  return {
    supabaseUrl: SUPABASE_URL,
    secretKey,
    geminiApiKey: "gemini-key",
    now: () => NOW,
    calls,
    fetch: vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push([url, init ?? {}]);
      return route(url, init ?? {});
    }) as unknown as typeof fetch,
  };
}

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

const ATTACHED = `${ID}/20261217030405-1.png`;

/** 合い言葉は通し、Gemini と Storage は成功する。レシピには候補の 1 枚目が付いている */
const okRoute: Route = (url) => {
  if (url.endsWith("/rpc/verify_recipe_photo_token")) return jsonResponse(200, true);
  if (url.includes("generativelanguage")) return jsonResponse(200, geminiResponse());
  if (url.includes("/rest/v1/recipes?")) return jsonResponse(200, [{ photo_path: ATTACHED }]);
  if (url.includes("/storage/v1/object/list/")) {
    return jsonResponse(200, [
      { name: "20261217030405-1.png", id: "a" },
      { name: "20261217030405-2.png", id: "b" },
      { name: "old", id: null },
    ]);
  }
  return jsonResponse(200, {});
};

function post(body: unknown, token: string | null = "token") {
  return new Request("https://example.supabase.co/functions/v1/recipe-photo", {
    method: "POST",
    headers: token === null ? {} : { "x-recipe-photo-token": token },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("parseRequest", () => {
  it("描く呼び出しを、前後の空白を落として読む", () => {
    expect(
      parseRequest({ action: "generate", recipeId: ID, dish: { ...DISH, nameEn: "  pork  " } }),
    ).toEqual({ action: "generate", recipeId: ID, dish: { ...DISH, nameEn: "pork" } });
  });

  it("消す呼び出しはレシピの ID だけを読み、ほかの場所の指定は受け取らない", () => {
    expect(
      parseRequest({ action: "cleanup", recipeId: ID, paths: ["20261216-bj6a/1-1.jpg"] }),
    ).toEqual({ action: "cleanup", recipeId: ID });
  });

  it.each([
    ["オブジェクトでない", null, /JSON のオブジェクト/],
    ["ID の形が違う", { action: "generate", recipeId: "abc", dish: DISH }, /recipeId/],
    ["action が違う", { action: "delete", recipeId: ID }, /generate か cleanup/],
    ["dish がない", { action: "generate", recipeId: ID }, /dish がない/],
    ["hot がない", { action: "generate", recipeId: ID, dish: { ...DISH, hot: "yes" } }, /dish.hot/],
    ["空の文", { action: "generate", recipeId: ID, dish: { ...DISH, vessel: " " } }, /dish.vessel/],
    [
      "長すぎる文",
      { action: "generate", recipeId: ID, dish: { ...DISH, plating: "a".repeat(401) } },
      /長すぎる/,
    ],
  ])("%s なら止める", (_, body, message) => {
    expect(() => parseRequest(body)).toThrow(BadRequestError);
    expect(() => parseRequest(body)).toThrow(message);
  });
});

describe("buildPrompt", () => {
  it("決まった型に、料理ごとの差し込みと角度を入れる", () => {
    const prompt = buildPrompt(DISH, ANGLES[0]);
    expect(prompt).toContain(
      "photo of pork ginger stir-fry (butano shogayaki), a Japanese home-cooked dish",
    );
    expect(prompt).toContain(`On the plate: ${DISH.ingredients}. Only these ingredients appear`);
    expect(prompt).toContain(`It is served in ${DISH.vessel}. Plating: ${DISH.plating}.`);
    expect(prompt).toContain(`Light: ${DISH.light}.`);
    expect(prompt).toContain(`Setting: a lived-in dining table, ${DISH.table}.`);
    expect(prompt).toContain(`Camera: ${ANGLES[0]}.`);
    expect(prompt).toContain("steam");
  });

  it("冷たい料理には湯気を書かない", () => {
    expect(buildPrompt({ ...DISH, hot: false }, ANGLES[1])).not.toContain("steam");
  });
});

describe("extractImage", () => {
  it("最後の画像と使った量を取り出す", () => {
    const response = geminiResponse();
    response.candidates[0].content.parts.push({
      inlineData: { mimeType: "image/jpeg", data: "bGFzdA==" },
    });
    expect(extractImage(response)).toEqual({
      mimeType: "image/jpeg",
      base64: "bGFzdA==",
      usage: { totalTokenCount: 1300 },
    });
  });

  it("snake_case の形も読み、形がなければ png とみなす", () => {
    expect(
      extractImage({ candidates: [{ content: { parts: [{ inline_data: { data: "eA==" } }] } }] }),
    ).toEqual({ mimeType: "image/png", base64: "eA==", usage: null });
  });

  it("画像がなければ、止めた理由を付けて止める", () => {
    expect(() => extractImage({ candidates: [{ finishReason: "SAFETY" }] })).toThrow(
      "Gemini の返事に画像がない（SAFETY）",
    );
    expect(() => extractImage(null)).toThrow(/画像がない$/);
  });
});

describe("photoPath と publicUrl", () => {
  it("レシピの ID のフォルダーに、時刻と番号で置く", () => {
    expect(photoPath(ID, NOW, 2, "image/jpeg")).toBe(`${ID}/20261217030405-2.jpg`);
    expect(publicUrl(SUPABASE_URL, `${ID}/a.jpg`)).toBe(
      `${SUPABASE_URL}/storage/v1/object/public/recipe-photos/${ID}/a.jpg`,
    );
  });

  it("置けない形の画像なら止める", () => {
    expect(() => photoPath(ID, NOW, 1, "image/gif")).toThrow("置けない画像の形: image/gif");
  });
});

describe("secretKeyFrom", () => {
  it("新しい形の鍵を先に読み、なければ古い形の鍵を読む", () => {
    const env = (values: Record<string, string>) => (name: string) => values[name];
    expect(
      secretKeyFrom(
        env({
          SUPABASE_SECRET_KEYS: '{"default":"sb_secret_a"}',
          SUPABASE_SERVICE_ROLE_KEY: "old",
        }),
      ),
    ).toBe("sb_secret_a");
    expect(
      secretKeyFrom(env({ SUPABASE_SECRET_KEYS: "{}", SUPABASE_SERVICE_ROLE_KEY: "old" })),
    ).toBe("old");
    expect(() => secretKeyFrom(env({}))).toThrow("秘密の鍵が動く場所にない");
  });
});

describe("handle", () => {
  it("2 枚を描いて置き、候補の場所と URL を返す", async () => {
    const env = makeEnv(okRoute);
    const response = await handle(post({ action: "generate", recipeId: ID, dish: DISH }), env);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      candidates: [1, 2].map((index) => ({
        path: `${ID}/20261217030405-${index}.png`,
        url: `${SUPABASE_URL}/storage/v1/object/public/recipe-photos/${ID}/20261217030405-${index}.png`,
        usage: { totalTokenCount: 1300 },
      })),
      errors: [],
    });

    const [verifyUrl, verifyInit] = env.calls[0];
    expect(verifyUrl).toBe(`${SUPABASE_URL}/rest/v1/rpc/verify_recipe_photo_token`);
    expect(verifyInit.headers).toEqual({
      apikey: "sb_secret_test",
      "Content-Type": "application/json",
    });
    expect(JSON.parse(String(verifyInit.body))).toEqual({ p_token: "token" });

    const geminiCalls = env.calls.filter(([url]) => url.includes("generativelanguage"));
    expect(geminiCalls).toHaveLength(2);
    const geminiBody = JSON.parse(String(geminiCalls[1][1].body));
    expect(geminiBody.contents[0].parts[0].text).toContain(ANGLES[1]);
    expect(geminiBody.generationConfig).toEqual({
      responseModalities: ["IMAGE"],
      imageConfig: { aspectRatio: "4:3", imageSize: "1K" },
    });
    expect(geminiCalls[0][1].headers).toMatchObject({ "x-goog-api-key": "gemini-key" });

    const uploads = env.calls.filter(([url]) => url.includes("/storage/v1/object/recipe-photos/"));
    expect(uploads.map(([url]) => url)).toEqual([
      `${SUPABASE_URL}/storage/v1/object/recipe-photos/${ID}/20261217030405-1.png`,
      `${SUPABASE_URL}/storage/v1/object/recipe-photos/${ID}/20261217030405-2.png`,
    ]);
    expect(uploads[0][1].headers).toMatchObject({
      "Content-Type": "image/png",
      "x-upsert": "false",
    });
    expect(new TextDecoder().decode(uploads[0][1].body as Uint8Array)).toBe("png-bytes");
  });

  it("古い形の鍵は Authorization にも入れる", async () => {
    const env = makeEnv(okRoute, "eyJold");
    await handle(post({ action: "cleanup", recipeId: ID }), env);
    expect(env.calls[0][1].headers).toMatchObject({
      apikey: "eyJold",
      Authorization: "Bearer eyJold",
    });
  });

  it("1 枚だけ描けたら、描けた 1 枚と理由を返す", async () => {
    let geminiCount = 0;
    const env = makeEnv((url, init) => {
      if (url.includes("generativelanguage")) {
        geminiCount += 1;
        return geminiCount === 1 ? jsonResponse(429, { error: "quota" }) : okRoute(url, init);
      }
      return okRoute(url, init);
    });
    const response = await handle(post({ action: "generate", recipeId: ID, dish: DISH }), env);
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.candidates).toHaveLength(1);
    expect(body.errors).toEqual(['Gemini が描けなかった（429: {"error":"quota"}）']);
  });

  it("1 枚も置けなければ 502 を返す", async () => {
    const env = makeEnv((url, init) =>
      url.includes("/storage/") ? new Response("denied", { status: 403 }) : okRoute(url, init),
    );
    const response = await handle(post({ action: "generate", recipeId: ID, dish: DISH }), env);
    expect(response.status).toBe(502);
    expect((await response.json()).errors).toEqual([
      "Storage に置けなかった（403: denied）",
      "Storage に置けなかった（403: denied）",
    ]);
  });

  it("いま付いている 1 枚を残して、フォルダーのほかの画像を消す", async () => {
    const env = makeEnv(okRoute);
    const response = await handle(post({ action: "cleanup", recipeId: ID }), env);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      kept: ATTACHED,
      removed: [`${ID}/20261217030405-2.png`],
    });
    expect(env.calls[1][0]).toBe(`${SUPABASE_URL}/rest/v1/recipes?id=eq.${ID}&select=photo_path`);
    const [listUrl, listInit] = env.calls[2];
    expect(listUrl).toBe(`${SUPABASE_URL}/storage/v1/object/list/recipe-photos`);
    expect(JSON.parse(String(listInit.body))).toEqual({ prefix: `${ID}/`, limit: 1000, offset: 0 });
    const [url, init] = env.calls[3];
    expect(url).toBe(`${SUPABASE_URL}/storage/v1/object/recipe-photos`);
    expect(init.method).toBe("DELETE");
    expect(JSON.parse(String(init.body))).toEqual({ prefixes: [`${ID}/20261217030405-2.png`] });
  });

  it("写真が付いていなければ、フォルダーの画像を全部消す", async () => {
    const env = makeEnv((url, init) =>
      url.includes("/rest/v1/recipes?")
        ? jsonResponse(200, [{ photo_path: null }])
        : okRoute(url, init),
    );
    const response = await handle(post({ action: "cleanup", recipeId: ID }), env);
    expect(await response.json()).toEqual({
      kept: null,
      removed: [`${ID}/20261217030405-1.png`, `${ID}/20261217030405-2.png`],
    });
  });

  it("消すものがなければ、消す呼び出しをしない", async () => {
    const env = makeEnv((url, init) =>
      url.includes("/storage/v1/object/list/") ? jsonResponse(200, []) : okRoute(url, init),
    );
    const response = await handle(post({ action: "cleanup", recipeId: ID }), env);
    expect(await response.json()).toEqual({ kept: ATTACHED, removed: [] });
    expect(env.calls.some(([, init]) => init.method === "DELETE")).toBe(false);
  });

  it("レシピがなければ 400 を返し、何も消さない", async () => {
    const env = makeEnv((url, init) =>
      url.includes("/rest/v1/recipes?") ? jsonResponse(200, []) : okRoute(url, init),
    );
    const response = await handle(post({ action: "cleanup", recipeId: ID }), env);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: `レシピがない: ${ID}` });
    expect(env.calls.some(([, init]) => init.method === "DELETE")).toBe(false);
  });

  it.each([
    ["レシピを読めない", "/rest/v1/recipes?", "レシピを読めなかった（500: no）"],
    ["一覧を読めない", "/storage/v1/object/list/", "Storage の一覧を読めなかった（500: no）"],
  ])("%s なら 500 を返し、何も消さない", async (_, part, error) => {
    const env = makeEnv((url, init) =>
      url.includes(part) ? new Response("no", { status: 500 }) : okRoute(url, init),
    );
    const response = await handle(post({ action: "cleanup", recipeId: ID }), env);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error });
    expect(env.calls.some(([, init]) => init.method === "DELETE")).toBe(false);
  });

  it("消せなければ 500 を返す", async () => {
    const env = makeEnv((url, init) =>
      init.method === "DELETE" ? new Response("no", { status: 500 }) : okRoute(url, init),
    );
    const response = await handle(post({ action: "cleanup", recipeId: ID }), env);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Storage から消せなかった（500: no）" });
  });

  it("合い言葉がない、または違えば、何もせず 401 を返す", async () => {
    const env = makeEnv((url, init) =>
      url.endsWith("/rpc/verify_recipe_photo_token")
        ? jsonResponse(200, false)
        : okRoute(url, init),
    );
    expect((await handle(post({}, null), env)).status).toBe(401);
    expect((await handle(post({}, "wrong"), env)).status).toBe(401);
    expect(env.calls).toHaveLength(1);
  });

  it("合い言葉を確かめられなければ 500 を返す", async () => {
    const env = makeEnv(() => new Response("down", { status: 503 }));
    const response = await handle(post({}), env);
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "合い言葉を確かめられない（503: down）" });
  });

  it("中身が読めなければ 400 を返す", async () => {
    const response = await handle(post("not json"), makeEnv(okRoute));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "中身が JSON のオブジェクトでない" });
  });

  it("POST 以外は受けない", async () => {
    const env = makeEnv(okRoute);
    const response = await handle(new Request("https://example.supabase.co/x"), env);
    expect(response.status).toBe(405);
    expect(env.calls).toHaveLength(0);
  });
});
