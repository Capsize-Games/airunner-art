/**
 * Standalone Vite plugin injecting SEO, Open Graph, and Twitter Card meta
 * tags from `client/meta.json` into `index.html`.
 */
import * as fs from "fs";
import * as path from "path";
import type { Plugin } from "vite";

interface ProjectMeta {
  title?: string;
  description?: string;
  url?: string;
  siteName?: string;
  image?: string;
  imageAlt?: string;
  imageWidth?: string;
  imageHeight?: string;
  twitterCard?: "summary" | "summary_large_image" | "app" | "player";
  twitterSite?: string;
  pwa?: {
    manifest?: string;
    appleTouchIcon?: string;
    themeColor?: string;
    appTitle?: string;
  };
}

const DEFAULT_META: ProjectMeta = {
  title: "AIRunner Art",
  description: "AI Runner Art — browser canvas and AI image generator.",
  url: "https://airunner.art",
  siteName: "AIRunner Art",
  twitterCard: "summary",
};

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function buildMetaTags(meta: ProjectMeta): string {
  const tags: string[] = [];

  if (meta.pwa?.manifest) {
    tags.push(`<link rel="manifest" href="${escapeHtml(meta.pwa.manifest)}" />`);
  }
  if (meta.pwa?.appleTouchIcon) {
    tags.push(
      `<link rel="apple-touch-icon" href="${escapeHtml(meta.pwa.appleTouchIcon)}" />`,
    );
  }
  if (meta.pwa?.themeColor) {
    tags.push(
      `<meta name="theme-color" content="${escapeHtml(meta.pwa.themeColor)}" />`,
    );
  }
  if (meta.pwa?.appTitle) {
    tags.push('<meta name="apple-mobile-web-app-capable" content="yes" />');
    tags.push(
      `<meta name="apple-mobile-web-app-title" content="${escapeHtml(meta.pwa.appTitle)}" />`,
    );
  }

  if (meta.title) {
    tags.push(`<title>${escapeHtml(meta.title)}</title>`);
  }
  if (meta.description) {
    tags.push(
      `<meta name="description" content="${escapeHtml(meta.description)}" />`,
    );
  }
  if (meta.title) {
    tags.push(
      `<meta property="og:title" content="${escapeHtml(meta.title)}" />`,
    );
  }
  if (meta.description) {
    tags.push(
      `<meta property="og:description" content="${escapeHtml(meta.description)}" />`,
    );
  }
  if (meta.url) {
    tags.push(`<meta property="og:url" content="${escapeHtml(meta.url)}" />`);
  }
  if (meta.siteName) {
    tags.push(
      `<meta property="og:site_name" content="${escapeHtml(meta.siteName)}" />`,
    );
  }
  tags.push('<meta property="og:type" content="website" />');
  if (meta.image) {
    tags.push(
      `<meta property="og:image" content="${escapeHtml(meta.image)}" />`,
    );
    if (meta.imageAlt) {
      tags.push(
        `<meta property="og:image:alt" content="${escapeHtml(meta.imageAlt)}" />`,
      );
    }
    if (meta.imageWidth) {
      tags.push(
        `<meta property="og:image:width" content="${escapeHtml(meta.imageWidth)}" />`,
      );
    }
    if (meta.imageHeight) {
      tags.push(
        `<meta property="og:image:height" content="${escapeHtml(meta.imageHeight)}" />`,
      );
    }
  }

  const card = meta.twitterCard || "summary_large_image";
  tags.push(`<meta name="twitter:card" content="${card}" />`);
  if (meta.title) {
    tags.push(
      `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`,
    );
  }
  if (meta.description) {
    tags.push(
      `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`,
    );
  }
  if (meta.image) {
    tags.push(
      `<meta name="twitter:image" content="${escapeHtml(meta.image)}" />`,
    );
  }
  if (meta.twitterSite) {
    tags.push(
      `<meta name="twitter:site" content="${escapeHtml(meta.twitterSite)}" />`,
    );
  }

  return `\n    <!-- Social media meta tags -->\n    ${tags.join("\n    ")}\n`;
}

function loadMetaConfig(): ProjectMeta {
  const metaPath = path.resolve(__dirname, "..", "meta.json");
  try {
    if (fs.existsSync(metaPath)) {
      const raw = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
      return { ...DEFAULT_META, ...raw };
    }
  } catch {
    console.warn("[meta-plugin] Could not read meta.json from", metaPath);
  }
  return DEFAULT_META;
}

export function metaPlugin(): Plugin {
  const meta = loadMetaConfig();

  return {
    name: "vite-meta-tags",
    enforce: "post",

    transformIndexHtml(html: string) {
      const tags = buildMetaTags(meta);
      const withoutTitle = html.replace(/<title>.*?<\/title>/, "");
      return withoutTitle.replace("</head>", `${tags}  </head>`);
    },
  };
}
