# Stamply

Stamply is a multi-tenant digital loyalty and stamp-card platform.

This repository uses npm workspaces and contains:

- `apps/web` - Next.js 16 web application
- `apps/api` - NestJS 12 API
- `packages/shared` - Shared TypeScript types
- `infrastructure/docker` - Local PostgreSQL infrastructure

## Prerequisites

- Node.js 24 or later
- npm
- Docker Desktop or another Docker environment

## Setup

1. Install dependencies from the repository root:

   ```bash
   npm install
   ```

2. Copy the example environment file and provide database credentials:

   ```bash
   copy .env.example .env
   ```

   Example values:

   ```dotenv
   PORT=3001
   POSTGRES_DB=stamply
   POSTGRES_USER=stamply
   POSTGRES_PASSWORD=stamply
   POSTGRES_PORT=5432
   DATABASE_URL="postgresql://stamply:stamply@localhost:5432/stamply"
   ```

3. Start PostgreSQL:

   ```bash
   docker compose --env-file .env -f infrastructure/docker/docker-compose.yml up -d
   ```

4. Generate the Prisma client:

   ```bash
   npm exec --workspace=@stamply/api prisma generate
   ```

## Development

Start the web application:

```bash
npm run dev:web
```

The web application runs at `http://localhost:3000`.

Start the API:

```bash
npm run dev:api
```

The API runs at `http://localhost:3001` by default.

## Available Commands

Run commands from the repository root:

| Command | Description |
| --- | --- |
| `npm run dev:web` | Start the Next.js development server |
| `npm run dev:api` | Start the NestJS development server |
| `npm run build` | Build all workspaces |
| `npm run lint` | Lint all workspaces |
| `npm run typecheck` | Typecheck all workspaces |

API-specific commands:

```bash
npm test --workspace=@stamply/api
npm run test:e2e --workspace=@stamply/api
npm run build --workspace=@stamply/api
npm run lint --workspace=@stamply/api
```

## Project Structure

```text
apps/
  api/
    prisma/
      schema.prisma
    src/
      generated/prisma/
      prisma/
  web/
    src/app/
packages/
  shared/
    src/
infrastructure/
  docker/
    docker-compose.yml
```

API implementation conventions, feature boundaries, and clean-architecture guidance are documented in [API Architecture](./docs/api-architecture.md).

## Database

PostgreSQL is managed through Docker Compose. The default data volume is `stamply_postgres_data`.

Stop the database while preserving data:

```bash
docker compose --env-file .env -f infrastructure/docker/docker-compose.yml down
```

Reset the local database and remove its volume:

```bash
docker compose --env-file .env -f infrastructure/docker/docker-compose.yml down -v
```
