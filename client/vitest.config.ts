import * as fs from "fs";
import * as path from "path";
import { defineConfig, mergeConfig, type Plugin } from "vitest/config";
import viteConfig from "./vite.config";

/**
 * Fallback resolver used only in standalone Vitest runs when `@airunner/client`
 * or `@airunner/art-panel` is not installed on disk, allowing `vi.mock()` to
 * intercept framework aliases cleanly without failing Vite's import analysis.
 */
function standaloneTestFallbackPlugin(): Plugin {
  const VIRTUAL_STUB_PREFIX = "\0airunner-test-stub:";
  return {
    name: "airunner-test-fallback-resolve",
    enforce: "post",
    async resolveId(id, importer) {
      if (
        id.startsWith("@/") ||
        id.startsWith("@airunner/client") ||
        id.startsWith("@airunner/art-panel")
      ) {
        const resolved = await this.resolve(id, importer, { skipSelf: true });
        if (resolved && fs.existsSync(resolved.id.split("?")[0])) {
          return resolved;
        }
        return VIRTUAL_STUB_PREFIX + id;
      }
      return null;
    },
    load(id) {
      if (id.startsWith(VIRTUAL_STUB_PREFIX)) {
        return "export default {};";
      }
      return null;
    },
  };
}

export default mergeConfig(
  viteConfig as Record<string, unknown>,
  defineConfig({
    plugins: [standaloneTestFallbackPlugin()],
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./test-setup.ts"],
      include: ["**/*.{test,spec}.{ts,tsx}"],
      exclude: ["node_modules", "dist"],
      css: {
        modules: {
          classNameStrategy: "non-scoped",
        },
      },
      server: {
        deps: {
          inline: [/@airunner\//],
        },
      },
    },
    resolve: {
      alias: {
        react: path.resolve(__dirname, "node_modules/react"),
        "react-dom": path.resolve(__dirname, "node_modules/react-dom"),
      },
    },
  }),
);
