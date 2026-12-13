// 仕様: docs/specs/screens.md#料理の詳細
import { describe, expect, it } from "vitest";
import { sourceSiteName } from "./source";

describe("sourceSiteName", () => {
  it.each([
    "https://www.youtube.com/watch?v=abc",
    "https://youtube.com/shorts/abc",
    "https://m.youtube.com/watch?v=abc",
    "https://youtu.be/abc",
  ])("%s は YouTube", (url) => {
    expect(sourceSiteName(url)).toBe("YouTube");
  });

  it("名前を決めていないサイトは住所の名前を出す", () => {
    expect(sourceSiteName("https://www.example.com/recipes/1")).toBe("example.com");
  });
});
