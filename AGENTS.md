# AGENTS.md

## Stack & layout

- NestJS 10 + TypeORM 0.3 + PostgreSQL; TypeScript compiled to CommonJS (`tsconfig.json`).
- Package manager is **pnpm 12** (`packageManager: pnpm@12.16.1`, `pnpm-lock.yaml`, Dockerfile). A `package-lock.json` also exists but is not used by the scripts.
- Code lives in `src/modules/<domain>/` as `*.entity.ts`, `dto/`, `*.service.ts`, `*.controller.ts`, `*.module.ts`. Register new modules in `src/app.module.ts`.
- Shared building blocks: `src/common/` (base/owned entities, enums, decimal transformer, guards, decorators, filters), `src/config/` (env validation + DB/TLS resolution), `src/database/` (data source, migrations, seed script).
- `src/guards/jwt-auth.guard.ts` is a dead duplicate; all imports use `src/common/guards/jwt-auth.guard.ts`.

## Setup & commands

```bash
cp .env.example .env   # JWT_SECRET must be >= 32 chars or the app refuses to boot
pnpm install
docker compose up -d db   # local PostgreSQL 16 on :5432 (only for DB_* mode)
pnpm run start:dev        # watch mode, API at http://localhost:${PORT}/api
pnpm run build            # nest build -> dist/ (the only automated verification)
pnpm run start:prod       # node dist/main
pnpm run seed             # ts-node src/database/seeds/seed.ts (uses SEED_* env vars)
pnpm run migration:run    # CLI on src/database/data-source.ts (ts-node)
pnpm run migration:revert
pnpm run migration:generate -- src/database/migrations/Name
pnpm run migration:run:prod   # CLI on dist/database/data-source.js (requires pnpm build)
pnpm run migrate:deploy       # node dist/database/migrate.js (baseline + pending)
```

- There is **no test, lint, or format script/config**. Verify changes with `pnpm run build` plus manual HTTP calls.
- `PORT` comes from `.env` (currently `4002`); Swagger is at `/api/docs` and is disabled when `NODE_ENV=production`.
- All routes are under the `/api` global prefix.
- `GET /api/health` (public) runs `SELECT 1`; it is Render's health check and bypasses RBAC.
- The local `.env` points at a Neon database, not the Docker one.

## Auth & RBAC

- JWT is enforced globally (`JwtAuthGuard` in `app.module.ts`); opt out per handler/class with `@Public()`.
- Auth routes are `POST /api/auth/registro`, `POST /api/auth/login`, `POST /api/auth/refresh`, `GET /api/auth/profile` — **not** the `/auth/register` and `/auth/me` paths the README mentions.
- Use `@UsuarioActual()` (alias `@CurrentUser()`) to get the caller. Its normalized `userId` comes from `userId`/`sub`/`id`.
- `JwtStrategy` re-loads the user and recomputes RBAC permissions on every request, so role/permission changes take effect without waiting for a new token.
- Token lifetimes are hardcoded to `1d` for both access and refresh tokens; `JWT_EXPIRES_IN` in `.env.example` is currently unused.
- RBAC model: `roles` (integer id) → `role_screens` (CRUD flags) → `screens`. Admin roles implicitly get every active screen with full CRUD; normal roles only get active assigned screens.
- `AdminGuard` is applied only to `/users`; `/roles`, `/screens`, and `/role-screens` currently require JWT only, so add `AdminGuard` yourself for new admin-only routes.
- Registration auto-assigns the first active non-admin role and seeds the default category catalog (`categories/default-categories.ts`).

## Data & API conventions

- User-scoped entities extend `OwnedEntity` (adds `userId`, FK cascade); others extend `AppBaseEntity` (UUID id + timestamptz timestamps). RBAC entities (`roles`, `screens`) use their own integer ids.
- Services take `userId` as the first argument and must validate that referenced accounts/categories/debts belong to that user. Never trust ids from the request alone.
- Money columns are `DECIMAL(14,2)` mapped to `number` via `decimalTransformer`; round computed values with `round2` from `common/decimal.transformer`. Enums live in `src/common/enums.ts`.
- Success responses are wrapped by `TransformInterceptor`: `{ message, ...data }`, arrays become `{ message, items: [...] }`. Decorate handlers with `@ResponseMessage()` and `@ApiGlobalResponse()`; do not hand-build the envelope. Errors are normalized by `HttpExceptionFilter` to `{ statusCode, message, path, timestamp }`.
- Two pagination styles and response shapes coexist:
  - Catalog endpoints (`/users`, `/roles`, `/screens`, `/role-screens`, `/notifications`, `/categories`) expose `GET .../paginado` with `PaginationQueryDto` (`pagina`, `registros`, `buscar`) and return `{ message, data, total }`.
  - `GET /api/transactions`, `/purchases`, `/sales`, `/production`, and `/inventory/movements` use `page`/`limit` and return `{ message, items, total, page, limit, pages }`.
  Match the surrounding controller instead of inventing a new shape.
- `GET /api/exports/*` writes PDF/XLSX buffers directly with `@Res()`, bypassing the response interceptor.
- DTO/field naming mixes English and Spanish (e.g. `concept`, `pagina`, `buscar`). `ValidationPipe` uses `whitelist` + `forbidNonWhitelisted`, so unknown fields return 400.
- Business operations live in their own modules: `suppliers`, `supplies`, `products` (`product_supplies` recipes), `inventory` (`inventory_movements` kardex), `purchases`, `sales`, `production`, and `business-reports` (`/api/business/reports/*`). `business` exposes `BusinessFinanceService`, which creates the linked income/expense transaction inside the same DB transaction as stock movements. Purchases increase supply stock and weighted average cost; sales decrease product stock and snapshot `unitCost` in `sale_items`; production consumes recipe supplies and increases product stock. Cancelling any operation reverts inventory and its auto-generated transaction.

## Database & migrations

- `DATABASE_URL` takes precedence over `DB_*` values. `.env` is gitignored.
- TLS is resolved in `src/config/database.config.ts` (shared by `app.module.ts`, `src/database/data-source.ts`, and the migration runner): explicit `DB_SSL` wins; otherwise `sslmode` from the URL; otherwise host detection (TLS for remote domains such as Neon/Render, no TLS for `localhost`, `host.docker.internal`, single-label names like `db`/`dpg-xxxx-a`, and `.local`/`.internal`). Neon requires TLS, so a URL without `?sslmode=require` still works.
- Migration runner for containers: `src/database/migrate.ts` → `dist/database/migrate.js` (`pnpm build`). It **baselines** `InitialSchema` when `users` already exists and `AddSavingsGoalEntries` when `savings_goal_entries` already exists (databases created with `DB_SYNCHRONIZE=true`), then applies pending migrations. The RBAC migration is idempotent (`IF NOT EXISTS`).
- New migrations must be idempotent (`IF NOT EXISTS`) because the deploy runner applies them to databases that may have been created with `DB_SYNCHRONIZE=true`.
- Dev relies on `DB_SYNCHRONIZE=true`; env validation rejects it when `NODE_ENV=production`.
- Migrations currently cover the full schema: `InitialSchema`, `AddSavingsGoalEntries`, `AddRbacNotificationsAndCalendar` (roles, screens, role_screens, `users.roleId`, notifications, budget_calendar_events), and `AddTortilleriaOperations` (suppliers, supplies, products, product_supplies, inventory_movements, purchases, purchase_items, sales, sale_items, productions). On an empty database, `migration:run` creates everything.
- Migrations use `uuid_generate_v4()`, so Postgres needs the `uuid-ossp` extension (migrations create it with `CREATE EXTENSION IF NOT EXISTS`).

## Seeding

- `pnpm run seed` ejecuta el mismo seeder idempotente que `GET /api/seed` (`SeedService`): crea/actualiza roles, pantallas, usuarios de configuración y permisos RBAC, y —cuando `SEED_DEMO_DATA` no es `false`— carga el catálogo financiero y la operación completa de la tortillería de **noviembre 2026** para el usuario demo `demo@tortilleria.local` (`Demo2026#`).
- Usuarios de configuración: `superAdmin@god.com` (Super Administrador), `admin@tortilleria.local` (Administrador General), `encargado@tortilleria.local` (Encargado de Sucursal), `cajero@tortilleria.local` (Cajero/Vendedor) y `produccion@tortilleria.local` (Producción/Inventario). Las contraseñas están documentadas en `src/modules/seed/data/inicio.ts`.
- Si se define `SEED_USER_EMAIL`, `pnpm run seed` además crea/reutiliza ese usuario como Administrador General con tres cuentas base (compatibilidad con el flujo anterior).
- La data demo incluye proveedores, insumos, productos con recetas, compras, lotes de producción, ventas diarias, movimientos de inventario, transacciones, presupuestos, deudas, metas, calendario y notificaciones. Compras/ventas/producción se ejecutan intercaladas por fecha (compra → producción → venta) mediante los servicios de negocio, así que el kardex y las transacciones automáticas quedan coherentes. Es re-ejecutable y no borra datos.
- `GET /api/seed` es **público** (en producción exige el header `x-seed-token` igual a `SEED_TOKEN`). No hace TRUNCATE; evita duplicados por claves naturales (email, nombre de proveedor/insumo/producto, factura, fecha+lote y fecha+cliente+notas de venta). Evita ejecutarlo contra una base real.

## Repo quirks worth knowing

- `README.md` contains unresolved merge-conflict markers and is outdated (wrong auth paths, port 3001, `npm` instead of `pnpm`). Treat code + `package.json` as truth.
- Two dashboard surfaces exist: `/api/dashboard/*` is the richer, current one (used by PDF/XLSX exports); `/api/reports/*` (`dashboard`, `budget-overview`, `analytics`) is the older summary API.
- Domain nesting to be aware of: budget calendar lives at `/api/budgets/calendar` (module under `budgets/calendar/`); savings goals expose `/api/savings-goals/:id/deposits|withdrawals|entries|balance`; users catalog endpoints are admin-only.
- `Dockerfile` is multi-stage: installs deps with `pnpm install --frozen-lockfile` (build) and `--prod` (runtime), compiles `dist/`, and starts `docker-entrypoint.sh` as user `node`. `pnpm-workspace.yaml` is mandatory in the image because it declares `allowBuilds` (without it pnpm 12+ fails with `ERR_PNPM_IGNORED_BUILDS`).
- `docker-entrypoint.sh` runs `migration:run` (with retries, `MIGRATION_ATTEMPTS`/`MIGRATION_RETRY_SECONDS`) unless `RUN_MIGRATIONS=false`, then `node dist/main.js`. Render's free plan has no `preDeployCommand`, so migrations run at container start.
- `.dockerignore` excludes `node_modules`, `dist`, `.env`, and docs: the build does not depend on host files.

## Render deployment

- `render.yaml` defines the Docker web service `capital-flow-api` (health check `/api/health`, `plan: free`). It does not create a database; it uses the existing Neon DB via `DATABASE_URL` (set manually in the dashboard; with or without `?sslmode=require`).
- `RUN_MIGRATIONS=true`: `dist/database/migrate.js` detects whether the database pre-existed (baseline) and applies only what is pending, so it works with Neon or a fresh database. If migrations fail, the container exits with code 1 and the deploy fails instead of starting with an incomplete schema.
- Neon requires TLS. `resolveSsl` enables it automatically on remote hosts; for your own non-TLS Postgres on a public domain, set `DB_SSL=false`.
- Minimum dashboard variables: `DATABASE_URL` (Neon) and `CORS_ORIGINS` (frontend URL(s), comma-separated). `JWT_SECRET` and `SEED_TOKEN` are generated by `generateValue: true`. In dev, CORS reflects any origin; `CORS_ORIGINS` is only enforced in production.
- Render injects `PORT`; the container listens on `0.0.0.0` and uses `4002` only as a local fallback.
