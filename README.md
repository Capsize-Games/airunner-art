# AIRunner Art

AIRunner Art is a browser-based canvas editor and AI image generation web application (`client/`) paired with the static landing page (`site/`) for [airunner.art](https://airunner.art/).

## Repository Structure

```text
.
├── client/                 # React + TypeScript + Vite application
│   ├── api/                # REST API wrappers (art generation, image browser)
│   ├── components/         # Layout, art view, and canvas/browser panels
│   ├── features/           # Canvas state, WebSocket sync, CivitAI browser
│   ├── public/             # Static public assets (favicon.svg)
│   ├── types/              # Ambient TypeScript module declarations
│   ├── utils/              # Shared image/data-URL utilities
│   └── vite-plugins/       # Standalone Vite plugins (extensions, meta, resolve)
├── site/                   # Static landing page for airunner.art
├── deploy/                 # Caddy reverse-proxy / static-serving config
├── Dockerfile              # Multi-stage build for site + client SPA
└── .github/workflows/      # CI checks (lint, unit tests, build, static site)
```

## Development (`client/`)

Prerequisites: Node.js 22+ and npm.

```bash
cd client
npm install
npm run dev
```

Available scripts in `client/`:

- `npm run dev` — start the Vite dev server (default port `5176`, proxies `/api/v1` to `VITE_API_PROXY_TARGET` or `http://127.0.0.1:8188`)
- `npm run build` — run TypeScript project build (`tsc -b`) and Vite production bundle
- `npm run lint` — run ESLint across TypeScript/TSX sources
- `npm test` — run Vitest unit tests

### Configuration Environment Variables

- `VITE_DEPLOYMENT` — `"edge"` (default) or `"cloud"`
- `VITE_API_BASE_URL` — backend API origin for production builds
- `VITE_API_PROXY_TARGET` — backend target for the Vite dev server `/api/v1` proxy (default `http://127.0.0.1:8188`)
- `AIRUNNER_MONOREPO_ROOT` — optional path to a local monorepo checkout when resolving `@airunner/client`, `@airunner/art-panel`, and `extensions/` from source instead of npm packages

## Static Landing Page (`site/`)

Preview `site/` locally with any static file server:

```bash
python3 -m http.server 8080 -d site
```

Note: `site/index.html` loads analytics from `https://stats.capsize.online/capsize-count.js`.

## Container Deployment

Build and run the multi-stage container (serves `site/` at `/` and the built `client/` SPA under `/app`, proxying `/api/v1/*` to `API_UPSTREAM`):

```bash
docker build -t airunner-art .
docker run -p 8080:80 -e API_UPSTREAM=host.docker.internal:8188 airunner-art
```

## License

MIT
