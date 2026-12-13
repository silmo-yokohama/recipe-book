// 仕様: docs/development/quality.md#テスト
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.ts", "scripts/**/*.test.mjs"],
    environment: "node",
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}", "scripts/**/*.mjs"],
      // database.types.ts は Supabase から自動で作る型の定義なので、テストの対象にしない
      exclude: ["**/*.test.*", "src/data/database.types.ts"],
      reporter: ["text", "json-summary"],
    },
  },
});
