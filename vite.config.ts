import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  root: "src/web",
  plugins: [react()],
  build: { outDir: "../../dist", emptyOutDir: true },
  server: { proxy: { "/api": "http://localhost:3000" } },
  test: {
    root: ".",
    include: ["tests/**/*.test.ts"],
    // Quality gate of the pipeline: the logic stays covered.
    coverage: { include: ["src/server/**", "src/web/*.ts"], reporter: ["text"], thresholds: { statements: 80, branches: 80 } },
  },
});
