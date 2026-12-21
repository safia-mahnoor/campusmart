# What was created and what it does

The website has three areas: buyer, vendor and admin. Next.js runs the interface and backend together. PostgreSQL stores real data.

| File/folder                                     | Important function                                                                                                                               |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `package.json` / `package-lock.json`            | Required packages and exact install versions; named run/test commands.                                                                           |
| `next.config.ts`                                | Cache Components, image settings, redirects, vendor short-URL rewrite and security headers.                                                      |
| `tsconfig.json`                                 | Strict TypeScript and `@/` imports pointing to `src/`.                                                                                           |
| `.env.example`                                  | Safe configuration template. Setup generates the private `.env.local`.                                                                           |
| `compose.yaml`                                  | Persistent PostgreSQL 16 on port 55433, health check and slow statement logging.                                                                 |
| `START_WINDOWS.cmd`                             | Windows shortcut for installing, setting up and starting the website.                                                                            |
| `src/app/layout.tsx`                            | Root HTML/body, local next/font font and default metadata.                                                                                       |
| `src/app/(marketing)`                           | Home, help centre and the friendly private-order 404 view. Parentheses do not appear in URLs.                                                    |
| `src/app/(shop)`                                | Public catalogue, product details, category hierarchy and vendor storefronts.                                                                    |
| `src/app/(auth)`                                | Login and registration with a simple centred layout.                                                                                             |
| `src/app/(private)`                             | Protected buyer, vendor and admin sections with persistent sidebars.                                                                             |
| `loading.tsx`, `error.tsx`, `not-found.tsx`     | Loading skeletons, retryable errors and meaningful missing-resource pages.                                                                       |
| `global-error.tsx`                              | Last-resort page if the root interface fails.                                                                                                    |
| `src/app/(shop)/template.tsx`                   | Replays the short enter animation on navigation; a persistent layout would not remount.                                                          |
| `src/proxy.ts`                                  | Redirects unsigned users to login while preserving the destination; checks private-order ownership before streaming so denial is HTTP 404.       |
| `src/db/schema.ts`                              | Drizzle definitions of the tables and their typed fields.                                                                                        |
| `src/db/index.ts`                               | One bounded PostgreSQL pool per process; Drizzle queries and duration-based slow-query logs.                                                     |
| `migrations/001_schema.sql`                     | Database tables, foreign keys, uniqueness and check constraints. SQL migrations are the schema authority.                                        |
| `migrations/002_performance_indexes.sql`        | Composite and partial indexes for catalogue and history queries.                                                                                 |
| `scripts/migrate.mjs`                           | Applies each migration once inside a transaction with an advisory lock.                                                                          |
| `scripts/seed.mjs`                              | Generates the required large, fictional data set and local demo accounts.                                                                        |
| `src/lib/validation.ts`                         | Zod rules, safe internal redirects, exact decimal-to-minor-unit conversion and allowed order transitions.                                        |
| `src/lib/session-token.ts`                      | Signs/verifies expiry-limited session JWTs using the established jose library.                                                                   |
| `src/lib/auth.ts`                               | Resolves a cookie to a still-valid database session and fresh role; `requireRole` and `apiUser` enforce access.                                  |
| `src/lib/catalogue.ts`                          | Tagged 60-second public caches; joined catalogue query; validated opaque keyset cursors.                                                         |
| `src/lib/reservations.ts`                       | Atomically decrements stock and saves an order; prevents duplicate request IDs; validates order ownership and transitions.                       |
| `src/lib/storage.ts`                            | Checks image types/sizes and decodes them with sharp; saves generated WebP names outside the public source tree.                                 |
| `src/actions/index.ts`                          | Validated Server Actions for auth, products, wishlist, reviews, order status, profile and moderation. Each action checks its own role/ownership. |
| `src/lib/http.ts`                               | Consistent JSON error responses, API request-duration logs, same-origin checks and small JSON bodies.                                            |
| `src/app/api`                                   | Product search, live stock, health, secret revalidation, session status and an additional reservation endpoint for concurrency testing.          |
| `src/app/uploads/[filename]/route.ts`           | Serves only valid immutable generated image filenames.                                                                                           |
| `src/components`                                | Small interactive controls and reusable Server Components; see RENDERING.md for boundaries.                                                      |
| `tests/unit`                                    | Validation, money and safe-redirect tests.                                                                                                       |
| `tests/e2e`                                     | Real-browser registration → browse → reserve → view order flow.                                                                                  |
| `scripts/integration.mjs`                       | HTTP/DB checks covering status codes, ownership, validation, revalidation and redirects.                                                         |
| `scripts/concurrency.mjs`                       | Fires two requests for the final unit and verifies one order, one conflict and safe retry.                                                       |
| `scripts/benchmark.mjs`                         | Actual EXPLAIN plans, N+1 query counts and OFFSET/keyset comparison.                                                                             |
| `scripts/lighthouse.mjs`, `scripts/analyze.mjs` | Reproducible mobile Lighthouse runs and before/after client bundle analysis.                                                                     |
| `docs/evidence`                                 | Actual test results, build output, plans, screenshots and measurements.                                                                          |

Simple flow: **browser → page/Server Action/Route Handler → permission checks → data layer → PostgreSQL**. The stock badge is the small client-side exception that polls an API; Server Components query the data layer directly.
