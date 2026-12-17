
FROM node:22-alpine

WORKDIR /app

# Copy workspace manifests first for dependency installation.
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages ./packages

# Install dependencies for the npm workspace.
RUN npm ci

# Copy API source code and Prisma configuration.
COPY apps/api ./apps/api

# Generate Prisma Client before compiling the API.
RUN npm exec --workspace=@stamply/api -- prisma generate --config prisma7.config.ts

# Build NestJS.
RUN npm run build --workspace=@stamply/api

EXPOSE 3000

CMD ["npm", "run", "start:prod", "--workspace=@stamply/api"]

