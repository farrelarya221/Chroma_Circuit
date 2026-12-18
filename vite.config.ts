import { defineConfig } from "vitest/config";
export default defineConfig({
  base: "./",
  test: {
    pool: "threads",
    include: ["tests/**/*.test.ts"],
    testTimeout: 90000,
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "physics", test: /rapier3d-compat/ },
            { name: "three", test: /node_modules[\\/]three[\\/]/ },
          ],
        },
      },
    },
  },
});
