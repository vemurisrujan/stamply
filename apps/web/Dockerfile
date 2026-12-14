
FROM node:22-alpine AS builder

WORKDIR /app

# Copy workspace manifests.
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages ./packages

# Install workspace dependencies.
RUN npm ci

# Copy Web source.
COPY apps/web ./apps/web

# Build Next.js standalone output.
RUN npm run build --workspace=@stamply/web


FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001
ENV HOSTNAME=0.0.0.0

# Copy standalone application.
COPY --from=builder /app/apps/web/.next/standalone ./

# Copy static assets.
COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static

# Copy public assets if the directory exists.
COPY --from=builder /app/apps/web/public ./apps/web/public

EXPOSE 3001

CMD ["node", "apps/web/server.js"]
