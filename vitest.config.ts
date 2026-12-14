/** Vitest projects for unit and integration tests. */
import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import { config } from "dotenv";
import { defineConfig } from "vitest/config";

if (!existsSync(".env")) copyFileSync(".env.example", ".env");
config();

export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  ssr: {
    external: ["isomorphic-dompurify", "jsdom", "undici"],
  },
  test: {
    passWithNoTests: true,
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/unit/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          fileParallelism: false,
          hookTimeout: 60_000,
          testTimeout: 60_000,
        },
      },
    ],
  },
});
