import * as fs from "fs";
import * as path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { extensionLoaderPlugin } from "./vite-plugins/extensions";
import { metaPlugin } from "./vite-plugins/meta";
import { crossPackageResolvePlugin } from "./vite-plugins/cross-package-resolve";

process.env.AIRUNNER_PROJECT = process.env.AIRUNNER_PROJECT || "airunner-art";

function resolvePackageDir(
  explicitEnvVar: string,
  pkgName: string,
  monorepoSubdir: string,
): string {
  const explicit = process.env[explicitEnvVar];
  if (explicit) {
    return path.resolve(explicit);
  }
  const vendored = path.resolve(__dirname, "..", "packages", path.basename(monorepoSubdir));
  if (fs.existsSync(vendored)) {
    return vendored;
  }
  const installed = path.resolve(__dirname, "node_modules", pkgName);
  if (fs.existsSync(installed)) {
    return installed;
  }
  const monorepoRoot = process.env.AIRUNNER_MONOREPO_ROOT;
  if (monorepoRoot) {
    const candidate = path.resolve(monorepoRoot, monorepoSubdir);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return installed;
}

const clientPkgDir = resolvePackageDir(
  "AIRUNNER_CLIENT_ROOT",
  "@airunner/client",
  "client",
);
const artPanelPkgDir = resolvePackageDir(
  "AIRUNNER_ART_PANEL_ROOT",
  "@airunner/art-panel",
  "packages/art-panel",
);

const envDir = process.env.AIRUNNER_MONOREPO_ROOT
  ? path.resolve(process.env.AIRUNNER_MONOREPO_ROOT)
  : path.resolve(__dirname, "..");

// https://vite.dev/config/
export default defineConfig({
  envDir,
  define: {
    "import.meta.env.VITE_DEPLOYMENT": JSON.stringify(
      process.env.VITE_DEPLOYMENT ?? "edge",
    ),
  },
  resolve: {
    alias: {
      "@": path.resolve(clientPkgDir, "src"),
      "@airunner/client": path.resolve(clientPkgDir, "src"),
      "@airunner/art-panel": artPanelPkgDir,
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        loadPaths: [path.resolve(__dirname, "node_modules")],
      },
    },
  },
  plugins: [
    crossPackageResolvePlugin(__dirname),
    react(),
    extensionLoaderPlugin(),
    metaPlugin(),
  ],
  server: {
    port: parseInt(process.env.VITE_PORT || "5176", 10),
    proxy: {
      "/api/v1": {
        target: process.env.VITE_API_PROXY_TARGET || "http://127.0.0.1:8188",
        changeOrigin: true,
        secure: false,
        ws: true,
      },
    },
  },
});
