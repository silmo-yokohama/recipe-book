// 仕様: docs/specs/data.md#edge-function-の呼び方
import { describe, expect, it } from "vitest";
import { geminiUrl, geminiUsage } from "./gemini.ts";

describe("geminiUrl", () => {
  it("モデルの generateContent の住所を作る", () => {
    expect(geminiUrl("gemini-test")).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent",
    );
  });
});

describe("geminiUsage", () => {
  it("使用量を取り出し、なければ null にする", () => {
    expect(geminiUsage({ usageMetadata: { totalTokenCount: 3 } })).toEqual({ totalTokenCount: 3 });
    expect(geminiUsage({})).toBeNull();
    expect(geminiUsage("x")).toBeNull();
  });
});
