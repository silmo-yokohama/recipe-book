// 仕様: docs/specs/architecture.md#同じことを-2-か所に書かない
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { IMAGE_COLORS } from "./styles";

const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

describe("画像に描くときの色", () => {
  test.each(Object.entries(IMAGE_COLORS))("%s は globals.css の色と同じ", (name, value) => {
    expect(css).toContain(`--color-${name}: ${value};`);
  });
});
