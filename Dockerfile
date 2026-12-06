# Multi-stage build for AIRunner Art (static landing + React/Vite client)
FROM node:22-alpine AS builder

WORKDIR /app/client

ARG VITE_DEPLOYMENT=cloud
ARG VITE_API_BASE_URL=
ENV VITE_DEPLOYMENT=${VITE_DEPLOYMENT}
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

COPY packages/ /app/packages/
COPY client/package.json client/package-lock.json* ./
RUN npm ci --ignore-scripts

COPY client/ ./
RUN npm run build

FROM caddy:2-alpine AS runtime

COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY site/ /srv/site/
COPY --from=builder /app/client/dist/ /srv/app/

EXPOSE 80 443

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:80/healthz || exit 1
