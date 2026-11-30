# ===============================
# 1. Builder Stage
# ===============================
FROM node:26-alpine3.24 AS builder

WORKDIR /app

ENV CI=true
ENV PNPM_CONF_CONFIRM_MODULES_PURGE=false

RUN npm install -g pnpm@12

# ===============================
# Workspace manifests
# ===============================
COPY pnpm-workspace.yaml ./

COPY shared/package.json shared/pnpm-lock.yaml ./shared/
COPY admin/package.json admin/pnpm-lock.yaml ./admin/

# ===============================
# Install workspace dependencies
# ===============================
RUN pnpm install

# ===============================
# Build shared package
# ===============================
COPY shared ./shared

RUN pnpm --filter @headdeck/shared build

# ===============================
# Build Admin
# ===============================
COPY admin ./admin

RUN rm -rf admin/.next
RUN pnpm --filter @headdeck/admin build

# Remove build-time environment files
RUN rm -f \
    /app/admin/.next/standalone/.env.production \
    /app/admin/.next/standalone/admin/.env.production


# ===============================
# 2. Runner Stage
# ===============================
FROM alpine:3.24 AS runner

RUN addgroup -g 1000 -S node && \
    adduser -u 1000 -S -G node node

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

EXPOSE 3000

# Upgrade OS packages and install runtime dependencies
RUN apk upgrade --no-cache && \
    apk add --no-cache \
        libstdc++ \
        libatomic \
        ca-certificates

# Copy Node.js runtime
COPY --from=builder /usr/local/bin/node /usr/local/bin/node

RUN node --version

# ===============================
# Copy standalone application
# ===============================
COPY --from=builder --chown=node:node /app/admin/public ./admin/public
COPY --from=builder --chown=node:node /app/admin/.next/static ./admin/.next/static
COPY --from=builder --chown=node:node /app/admin/.next/standalone ./

WORKDIR /app/admin

RUN mkdir -p .next/cache && \
    chown node:node /app /app/admin && \
    chown -R node:node .next

USER node

CMD ["node", "server.js"]