/**
 * Standalone Vite plugin providing the `virtual:extensions` module.
 *
 * When `AIRUNNER_MONOREPO_ROOT` (or a sibling `extensions/` directory) is
 * configured and contains client extensions, loads their `routes.tsx`,
 * `Provider.tsx`, `BottomBar.tsx`, and `headers.ts`. Otherwise emits empty
 * standalone fallbacks so `airunner-art` builds and tests cleanly without a
 * surrounding monorepo.
 */
import * as fs from "fs";
import * as path from "path";
import type { Plugin } from "vite";

const VIRTUAL_MODULE_ID = "virtual:extensions";
const RESOLVED_VIRTUAL_MODULE_ID = "\0" + VIRTUAL_MODULE_ID;

function resolveExtensionsDir(): string | null {
  const monorepoRoot = process.env.AIRUNNER_MONOREPO_ROOT;
  const candidates = [
    ...(monorepoRoot ? [path.resolve(monorepoRoot, "extensions")] : []),
    path.resolve(__dirname, "../../extensions"),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
      return dir;
    }
  }
  return null;
}

function parseExtensionNames(): string[] {
  const raw = process.env.AIRUNNER_EXTENSIONS || "";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => s.replace(/^extensions\./, "").replace(/\.config$/, ""));
}

function autodiscoverExtensions(extensionsDir: string): string[] {
  const names: string[] = [];
  try {
    for (const entry of fs.readdirSync(extensionsDir)) {
      const entryPath = path.join(extensionsDir, entry);
      if (!fs.statSync(entryPath).isDirectory()) continue;
      if (fs.existsSync(path.join(entryPath, "config.py"))) {
        names.push(entry);
      }
    }
  } catch {
    // No extensions directory in standalone builds.
  }
  return names;
}

export function extensionLoaderPlugin(): Plugin {
  const extensionsDir = resolveExtensionsDir();

  return {
    name: "airunner-extension-loader",
    enforce: "pre",

    configureServer(server) {
      if (!extensionsDir || !fs.existsSync(extensionsDir)) return;
      server.watcher.add(extensionsDir);
      server.watcher.on("all", (_event, file) => {
        if (!file.startsWith(extensionsDir)) return;
        const mod = server.moduleGraph.getModuleById(
          RESOLVED_VIRTUAL_MODULE_ID,
        );
        if (mod) {
          server.moduleGraph.invalidateModule(mod);
          server.ws.send({ type: "full-reload" });
        }
      });
    },

    resolveId(id) {
      if (id === VIRTUAL_MODULE_ID) return RESOLVED_VIRTUAL_MODULE_ID;
      if (extensionsDir && id.startsWith("@extensions/")) {
        const rel = id.slice("@extensions/".length);
        const base = path.join(extensionsDir, rel);
        const candidates = [
          base,
          `${base}.tsx`,
          `${base}.ts`,
          `${base}.jsx`,
          `${base}.js`,
          path.join(base, "index.tsx"),
          path.join(base, "index.ts"),
        ];
        for (const candidate of candidates) {
          if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
            return candidate;
          }
        }
      }
      return null;
    },

    load(id) {
      if (id !== RESOLVED_VIRTUAL_MODULE_ID) return null;

      if (!extensionsDir) {
        return [
          "export const extensionRouteElements = [];",
          "export const extensionProviders = [];",
          "export const extensionBottomBarItems = null;",
          "export function getRequestHeaders() { return {}; }",
        ].join("\n");
      }

      let extNames = parseExtensionNames();
      if (extNames.length === 0) {
        extNames = autodiscoverExtensions(extensionsDir);
      }

      const imports: string[] = [];
      const routeElements: string[] = [];
      const providers: string[] = [];
      const headerGetters: string[] = [];
      const bottomBarIndices: number[] = [];

      extNames.forEach((name, i) => {
        const clientDir = path.join(extensionsDir, name, "client");
        if (!fs.existsSync(clientDir)) return;

        if (fs.existsSync(path.join(clientDir, "routes.tsx"))) {
          imports.push(
            `import { extensionRouteElements as ext${i}RouteElements } from "@extensions/${name}/client/routes";`,
          );
          routeElements.push(`...ext${i}RouteElements`);
        }
        if (fs.existsSync(path.join(clientDir, "Provider.tsx"))) {
          imports.push(
            `import { Provider as Ext${i}Provider } from "@extensions/${name}/client/Provider";`,
          );
          providers.push(`Ext${i}Provider`);
        }
        if (fs.existsSync(path.join(clientDir, "BottomBar.tsx"))) {
          imports.push(
            `import { BottomBar as Ext${i}BottomBar } from "@extensions/${name}/client/BottomBar";`,
          );
          bottomBarIndices.push(i);
        }
        if (fs.existsSync(path.join(clientDir, "headers.ts"))) {
          imports.push(
            `import { getRequestHeaders as ext${i}GetRequestHeaders } from "@extensions/${name}/client/headers";`,
          );
          headerGetters.push(`ext${i}GetRequestHeaders`);
        }
      });

      const bottomBarName =
        bottomBarIndices.length === 0
          ? "null"
          : bottomBarIndices.length === 1
            ? `/* @__PURE__ */React.createElement(Ext${bottomBarIndices[0]}BottomBar)`
            : `/* @__PURE__ */React.createElement(React.Fragment, null, ${bottomBarIndices
                .map((i) => `/* @__PURE__ */React.createElement(Ext${i}BottomBar)`)
                .join(", ")})`;

      const headerGetterBody =
        headerGetters.length > 0
          ? headerGetters.map((fn) => `Object.assign(h, ${fn}())`).join("; ")
          : "";
      const getRequestHeadersFn = headerGetterBody
        ? `export function getRequestHeaders() { const h = {}; ${headerGetterBody}; return h; }`
        : `export function getRequestHeaders() { return {}; }`;

      const lines = [
        ...(bottomBarIndices.length > 0 ? ['import React from "react";'] : []),
        imports.join("\n"),
        `export const extensionRouteElements = [${routeElements.join(", ")}];`,
        `export const extensionProviders = [${providers.join(", ")}];`,
        `export const extensionBottomBarItems = ${bottomBarName};`,
        getRequestHeadersFn,
      ];
      return lines.filter(Boolean).join("\n");
    },
  };
}
