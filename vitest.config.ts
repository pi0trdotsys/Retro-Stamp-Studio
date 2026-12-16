import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Osobny config, bo vite.config.ts to wrapper Lovable (TanStack Start + nitro),
// którego testy nie potrzebują.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
