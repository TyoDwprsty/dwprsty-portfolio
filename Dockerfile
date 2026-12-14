# Production image for Dokploy (or any Docker host).
#
#   docker build -t portfolio .
#   docker run -p 3000:3000 --env-file .env -v portfolio-uploads:/app/storage portfolio
#
# On start the container applies pending Prisma migrations, then runs the
# standalone Next.js server. Uploaded images live in /app/storage: mount a
# volume there so they survive redeploys.

FROM node:22-bookworm-slim AS base
# Prisma's migration engine needs OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1

# ---- dependencies (postinstall runs `prisma generate`) ----
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

# ---- build ----
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---- Prisma CLI for `migrate deploy` at start-up, kept apart from the app ----
FROM base AS migrator
WORKDIR /migrate
COPY package.json ./package.app.json
RUN PRISMA_VERSION=$(node -p "require('./package.app.json').devDependencies.prisma") \
  && DOTENV_VERSION=$(node -p "require('./package.app.json').devDependencies.dotenv") \
  && npm init -y > /dev/null \
  && npm install --omit=dev --no-audit --no-fund "prisma@${PRISMA_VERSION}" "dotenv@${DOTENV_VERSION}" \
  && rm package.app.json
COPY prisma.config.ts ./
COPY prisma ./prisma

# ---- runtime ----
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=migrator --chown=nextjs:nodejs /migrate /migrate
COPY --chmod=755 docker/entrypoint.sh /usr/local/bin/entrypoint.sh

# Uploaded images. Mount a volume here (a named volume inherits this ownership).
RUN mkdir -p /app/storage/uploads && chown -R nextjs:nodejs /app/storage

USER nextjs
EXPOSE 3000
ENTRYPOINT ["entrypoint.sh"]
