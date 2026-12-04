import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/core/**", "src/popup/view.ts"],
      thresholds: { lines: 90, functions: 90, branches: 85 },
    },
  },
});
