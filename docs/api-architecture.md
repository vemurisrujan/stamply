# Stamply API Architecture

## Goal

Keep HTTP concerns, application use cases, and persistence concerns separated while preserving NestJS conventions. Organize code primarily by feature, not by technical layer.

This is an intentionally pragmatic clean architecture: small features may omit a separate use-case or repository layer, but the dependencies must remain in one direction.

```text
HTTP adapters -> application services/use cases -> domain types and ports
                          |
                          v
                    infrastructure
```

Application code must not import generated Prisma models or implement SQL through a controller.

## API Structure

```text
apps/api/src/
  main.ts
  app.module.ts
  config/
  common/
    decorators/
    filters/
    guards/
    pipes/
    interceptors/
    types/
  prisma/
    prisma.module.ts
    prisma.service.ts
  generated/
    prisma/                 # generated; never edit manually
  auth/
    auth.module.ts
    auth.controller.ts
    auth.service.ts
    dto/
    password/
    password.service.ts
  tenants/
    tenant.module.ts
    tenant.controller.ts
    tenant.service.ts
    tenant.repository.ts
    dto/
    entities/
  businesses/
  branches/
  users/
```

Add a new top-level folder for every bounded product feature. Shared infrastructure belongs in `common/` or a named integration folder.

## Feature Layout

Use these files only where the feature needs them:

```text
feature/
  feature.module.ts
  feature.controller.ts
  feature.service.ts
  feature.repository.ts
  dto/
  entities/
  exceptions/
  feature.service.spec.ts
  feature.controller.spec.ts
```

| File | Responsibility |
| --- | --- |
| `feature.controller.ts` | HTTP routes, parameters, response status, and authentication |
| `feature.service.ts` | Orchestrates one or more use cases and enforces application rules |
| `feature.repository.ts` | Accesses persistence behind an interface or a feature-specific class |
| `dto/` | Validates external input and defines HTTP response shapes |
| `entities/` | Defines feature-owned domain types that are independent of Prisma |
| `feature.module.ts` | Wires providers and exports only the feature API that other features need |

Keep controller methods thin. A controller should parse and delegate; it should not query Prisma or contain business rules.

## Dependency Rules

- Controllers depend on services.
- Services depend on domain types and repository/port abstractions.
- Prisma repositories adapt Prisma data to application types.
- `PrismaService` is infrastructure and must not be injected into controllers.
- Feature modules communicate through exported services or explicit application interfaces, not by importing another feature's internals.
- Domain/application code does not import Nest HTTP decorators or Prisma generated types.
- External libraries are isolated at the boundary; they should not leak through every service.

For a straightforward feature, inject `PrismaService` into a repository rather than into the controller or feature service. Move to a dedicated repository once persistence queries become reusable or testable application logic is coupled to Prisma.

## Module Boundaries

Each feature has one module as its composition root:

```ts
@Module({
  imports: [PrismaModule],
  controllers: [TenantController],
  providers: [TenantService, TenantRepository],
  exports: [TenantService],
})
export class TenantModule {}
```

Export services only when another module genuinely needs them. Do not export repositories unless there is an intentional cross-feature repository contract.

The root `AppModule` should only compose modules and global infrastructure. Feature modules should not depend on `AppModule`.

## DTOs and Validation

Prefer a Standard Schema with NestJS `StandardSchemaValidationPipe` for new routes. When using `class-validator`, keep HTTP DTO classes in `dto/` and use a global `ValidationPipe` configured with:

- `whitelist: true`
- `transform: true`
- `forbidNonWhitelisted: true`

Separate create, update, query, and response types. Do not expose Prisma entities or password hashes in HTTP responses.

All external identifiers should be validated before use. UUID fields and pagination parameters need explicit validation and stable limits.

## Multi-Tenant Rules

Every tenant-owned read or write must include and verify the tenant context.

- Derive tenant context from an authenticated session/token, not a user-controlled tenant field.
- Guard the route at the authentication and authorization boundaries.
- Use tenant-aware services or repositories for tenant-scoped operations.
- Include `tenantId` in every tenant-owned query.
- Never rely only on a global Prisma client for tenant isolation.
- Use database constraints and indexes to enforce or support isolation.

Tenant rules belong in the application/authorization layer. A controller must not accept `tenantId` and assume it is safe.

## Errors

Map domain and application failures to stable HTTP responses using Nest exception types or a small global exception filter.

- `400`: malformed input
- `401`: unauthenticated
- `403`: authenticated but unauthorized
- `404`: resource not found in the caller's scope
- `409`: conflicting state
- `422`: semantically invalid input

Do not expose stack traces, database errors, password hashes, or internal identifiers to API consumers.

## Configuration and Lifecycle

Keep environment loading and required configuration validation in `config/`.

- Fail startup when required environment variables are missing.
- Keep secrets outside source control.
- Keep database connection lifecycle in `PrismaService`.
- Define application shutdown and external-resource cleanup in Nest lifecycle hooks.
- Configure CORS, global validation, prefixes, and Swagger/OpenAPI in `main.ts` or dedicated modules.

## Testing

Place unit tests beside implementation files:

- `*.service.spec.ts`
- `*.controller.spec.ts`
- `*.repository.spec.ts`

Use Vitest and `vi.fn()`, as required for this ESM project. Mock ports and dependencies; test application behavior rather than framework internals.

Add focused tests for:

- Valid and invalid input
- Authorization and tenant isolation
- Service state transitions
- Repository query behavior with a test database
- Controller status and response mapping

Use the existing e2e suite only for cross-module HTTP behavior that cannot be covered by a focused unit test.

## Prisma and Database

Prisma is infrastructure. Keep the schema in `apps/api/prisma/schema.prisma` and generated output in `apps/api/src/generated/prisma/`.

- Never edit generated files.
- Run `npx prisma generate` after schema changes.
- Add migrations for schema changes.
- Name indexes and constraints according to the queries they support.
- Repositories own Prisma query details.
- Use transactions for operations that must succeed or fail together.
- Design tenant-owned models to include `tenantId` where isolation is not inherited through a parent relation.

## Naming Conventions

- Modules: PascalCase ending in `Module`, such as `AuthModule`.
- Controllers: PascalCase ending in `Controller`, such as `TenantController`.
- Services: PascalCase ending in `Service`, such as `PasswordService`.
- Repositories: PascalCase ending in `Repository`, such as `TenantRepository`.
- Routes: lowercase nouns and stable plural resource names, such as `/tenants/:tenantId/branches`.
- Files: kebab-case for directories and lower-case dot-delimited Nest files, such as `password.service.ts`.
- DTO classes/types: explicit create/update/query names, such as `CreateTenantDto`.
- Ports/interfaces: describe capability, such as `TenantStore`, not implementation.

## Implementation Order

When creating a feature:

1. Define the HTTP contract and validation.
2. Define the domain/application behavior.
3. Define the persistence operations it needs.
4. Implement the repository adapter.
5. Wire the feature module.
6. Add focused unit and e2e coverage.
7. Add migrations and tenant indexes before exposing the endpoint.
