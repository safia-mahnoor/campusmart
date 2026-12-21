# Actual verification status

- Production Next.js build: passed (full route output in evidence/build-output.txt).
- ESLint and strict TypeScript: passed.
- Unit tests: 27 passed.
- HTTP integration checks: 15 passed, including real HTTP 404 for another buyer’s order.
- Browser flows: 2 passed (buyer registration/browse/reserve/order; vendor upload/create/edit/immediate cache refresh).
- Last-unit concurrency and idempotent retry: passed (201 + 409; one order; repeat winner request returns 200 with same order).
- PostgreSQL seed: 500 users, 50 vendors, 2,000 products, 5,000 orders.
- Query measurements and N+1 counts: actual executions; JSON includes the before/after plans.
- Final Lighthouse mobile scores: home 98, product 92, catalogue 97; SEO and accessibility 100 on all three. All measured LCP values below 2.5 seconds and CLS values below 0.1.
- Bundle comparison: filter client boundary 36,914 -> 10,597 gzip bytes; shared chunks are included in each boundary, so rows must not be summed.
- Local font subset: original 759,720-byte TTF -> 91,620-byte WOFF2 with optional display. A reserved main viewport prevents the loading footer shifting into view. Native image optimisation and lazy filter controls remain enabled.

## Measurement conditions and limits

Checks ran in a Linux verification workspace on Node.js 24.24.0 and a real PostgreSQL 16.11 server. Docker Desktop was unavailable in that workspace; the database server was launched natively for testing. The supplied Windows workflow uses Docker PostgreSQL 16, Node.js 24.11.1 and npm.cmd. It must still be run on the user’s own computer; no claim of a Windows execution is made.

Lighthouse used Chromium, the mobile simulated-throttling profile and the local production server. Results are local lab measurements, not field Core Web Vitals or public-hosting guarantees. Raw JSON and HTML reports are included. The bundle baseline eagerly loads the filter/Zod controls; the final source loads them on demand. Font/layout/accessibility improvements are measured separately in the Lighthouse comparison. An intermediate font-only iteration was investigated before the final passing run; it is not represented as the final result.

Public deployment, a real GitHub remote/CI run, individual student contributions and the live viva remain external/team tasks. An actual 5 minute 54 second silent recorded walkthrough is included under docs/evidence/video; the team should review it and add its own explanation.
