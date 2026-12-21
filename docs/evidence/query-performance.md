# Measured PostgreSQL query evidence

5 warm runs per plan; median EXPLAIN execution time; same data; temporary index DDL rolled back

| Query | Before (ms) | After (ms) |
|---|---:|---:|
| Published products by category and price | 1.939 | 0.057 |
| Buyer order history | 0.198 | 0.063 |
| Latest public products | 1.101 | 0.038 |

N+1: 41 queries -> 1 query for 20 products.

Timings are local measurements on this fixture, not production guarantees. Small query times may vary or increase even when a sort is removed. Full before/after plans are in query-performance.json.

Deep pagination (offset 1500): OFFSET 0.319 ms; keyset 0.027 ms. Cursor lookup is setup, excluded from the keyset page request.
