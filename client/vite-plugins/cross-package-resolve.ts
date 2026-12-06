/**
 * Resolves bare-specifier imports (e.g. `react`, `lucide-react`) from linked
 * or monorepo-external packages back to `client/node_modules` when
 * `AIRUNNER_MONOREPO_ROOT` or linked workspace packages live outside `client/`.
 */
import * as path from "path";
import type { Plugin } from "vite";

export function crossPackageResolvePlugin(clientDir: string): Plugin {
  const normalizedClientDir = path.resolve(clientDir) + path.sep;
  const anchor = path.resolve(clientDir, "main.tsx");

  return {
    name: "airunner-cross-package-resolve",
    enforce: "pre",

    async resolveId(id, importer) {
      if (!importer || id.startsWith(".") || path.isAbsolute(id)) {
        return null;
      }
      if (id.startsWith("virtual:") || id.startsWith("\0")) {
        return null;
      }
      if (importer.startsWith(normalizedClientDir)) {
        return null;
      }
      return this.resolve(id, anchor, { skipSelf: true });
    },
  };
}
