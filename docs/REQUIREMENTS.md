# Requirement-to-file checklist

Implemented software is mapped below. The final verification ledger records which checks actually ran. External/account-dependent deliverables are deliberately separate.

| Brief item                                                            | Code / evidence                                                                                                                                     |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| M1.1 Next.js App Router, TS, ESLint, src, alias, env, next/font/image | create-next-app scaffold; package/tsconfig/eslint/next.config; local font and image components.                                                     |
| M1.2 Every required public/auth/account/vendor/admin route            | `src/app`; see APP_TREE.txt.                                                                                                                        |
| M1.3 Three+ route groups, private folder                              | Four groups; products/_components.                                                                                                                  |
| M1.4 Root/shop/area layouts, template                                 | app/layout, group/area layouts, shop/template; RENDERING.md.                                                                                        |
| M1.5 Loading, error, not-found, global error                          | Special files in each major segment.                                                                                                                |
| M1.6 Link, active nav, debounced URL search                           | nav.tsx, search-box.tsx; query replacement resets cursors.                                                                                          |
| M2.1 PostgreSQL + ORM + seed volume                                   | Drizzle/pg, migrations, seed.mjs; actual counts recorded.                                                                                           |
| M2.2 Exact rendering choices                                          | RENDERING.md; actual next build output, including 60-second cached routes.                                                                          |
| M2.3 Small client boundaries                                          | RENDERING.md table; pages/layouts stay server-side.                                                                                                 |
| M2.4 Metadata/OG/sitemap/robots/JSON-LD                               | Product/vendor/category pages, sitemap.ts, robots.ts.                                                                                               |
| M2.5 Tag/path invalidation                                            | Product Actions, secret webhook handler; vendor browser test and cache screenshots. Actual local walkthrough is included under docs/evidence/video. |
| M3.1 Register/login/roles/passwords/cookies                           | Actions, auth.ts, session-token.ts, DB sessions and login limiter.                                                                                  |
| M3.2 Two-level protection and safe next                               | proxy.ts plus per-page/Action/Handler checks. Private-order pre-stream gate guarantees real 404.                                                    |
| M3.3 Validated required mutations                                     | Actions for auth, product CRUD, wishlist, completed-order reviews and order status.                                                                 |
| M3.4 Last-unit concurrency                                            | reservations.ts; concurrency.mjs proves 201 + 409 and one order.                                                                                    |
| M3.5 Redirects/rewrite                                                | next.config.ts; integration checks and RENDERING.md.                                                                                                |
| M3.6 Up to five validated uploads                                     | storage.ts, UploadInput, upload route, next/image, persistent directory; vendor browser test.                                                       |
| M4.1 Three query plans and indexes                                    | benchmark.mjs, migrations/002; before/after JSON plans and timings.                                                                                 |
| M4.1 N+1                                                              | Measured 41 calls → 1 for 20 products; catalogue implementation is joined.                                                                          |
| M4.1 Pooling                                                          | Global bounded pg Pool; deployment guide explains pooled serverless URLs.                                                                           |
| M4.1 Keyset vs OFFSET                                                 | Application uses validated cursors; benchmark compares deep pages.                                                                                  |
| M4.2 Lighthouse and bundles                                           | Reproducible scripts, real JSON/HTML measurements, subset local font and on-demand filter controls. Targets are checked, not assumed.               |
| M4.3 Deployment                                                       | Dockerfile + persistent-volume/hosted-database guide supplied. Public URL and production verification require team hosting access.                  |
| M4.4 Monitoring                                                       | API duration logs, slow-query logs, database-pinging health endpoint.                                                                               |
| Security, accessibility, responsive, strict TS, lint                  | Server/client constraints, error shape, labels/focus/alt text, reduced-motion CSS, mobile layout, verification ledger.                              |
| 10+ tests and full E2E flow                                           | Unit validation/money tests, HTTP integration/concurrency, buyer and vendor browser tests.                                                          |
| Technical report 10–15 PDF pages                                      | CampusMart_Technical_Report.pdf.                                                                                                                    |
| Demo video 5–8 min                                                    | Actual 5:54 silent local recording included; final team narration/delivery is personal work.                                                        |
| Git repository / every member’s history                               | Source-ready Git handoff and team instructions; real student authorship and remote push cannot be fabricated.                                       |
| Individual contribution + AI declaration                              | CONTRIBUTIONS.md; team must complete actual contributions.                                                                                          |
| Live presentation/viva                                                | Preparation guide supplied; actual participation remains the team’s task.                                                                           |

Stretch goals are optional. This baseline does not claim parallel/intercepting routes, internationalisation, a Redis tier, live payment processing or real email sending.
