# Stage 1: Base
FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

# Stage 2: Dependencies
FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml* pnpm-workspace.yaml .pnpmrc* ./
RUN pnpm install --frozen-lockfile

# Stage 3: Builder
FROM base AS builder
WORKDIR /app
ARG TARGETARCH
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
RUN pnpm build && \
    case "$TARGETARCH" in \
      amd64) LIBSQL_ARCH=x64 ;; \
      arm64) LIBSQL_ARCH=arm64 ;; \
      *) echo "Unsupported LibSQL musl architecture: $TARGETARCH" >&2; exit 1 ;; \
    esac && \
    LIBSQL_PACKAGE="$(find /app/node_modules/.pnpm -path "*/node_modules/@libsql/linux-${LIBSQL_ARCH}-musl/package.json" -print -quit)" && \
    test -n "$LIBSQL_PACKAGE" && \
    mkdir -p /app/libsql-runtime/@libsql && \
    cp -R "$(dirname "$LIBSQL_PACKAGE")" "/app/libsql-runtime/@libsql/linux-${LIBSQL_ARCH}-musl"

# Stage 4: Production Runner
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Public folder if exists, and standalone files
COPY --from=builder /app/public* ./public/
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/libsql-runtime/@libsql ./node_modules/@libsql/

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
