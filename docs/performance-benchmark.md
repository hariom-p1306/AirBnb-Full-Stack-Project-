# StayEase – Performance Benchmark Report

## 1. Project Overview

StayEase is a full-stack property listing and booking platform built using Node.js, Express.js, MongoDB, and EJS.

- Dataset: 1,000 listings
- Database: MongoDB Atlas
- Search: Normalized prefix-based search
- Pagination: 20 listings per page
- Load testing: Autocannon

## 2. MongoDB Query Optimization

Added normalized search fields:
- `titleSearch`
- `locationSearch`
- `countrySearch`

Created indexes to optimize common query patterns:

| Index | Purpose |
|---|---|
| `titleSearch_idx` | Title prefix search |
| `locationSearch_idx` | Location prefix search |
| `countrySearch_idx` | Country prefix search |
| `category_createdAt_idx` | Category filtering and sorting |
| `owner_createdAt_idx` | Host-specific listing queries |
| `price_idx` | Price sorting |

### Documents Examined

| Query | Before | After | Reduction |
|---|---:|---:|---:|
| Category | 1,000 | 125 | 87.5% |
| Host | 1,000 | 34 | 96.6% |
| Price sort | 1,000 | 20 | 98% |
| Location prefix search | 1,000 | 77 | 92.3% |

*Results are based on MongoDB explain-plan measurements on the 1,000-listing Atlas demo dataset.*

## 3. Atlas Query Latency Benchmark

Measured 100 queries after 10 warm-up queries.

| Query | Average | P50 | P95 |
|---|---:|---:|---:|
| Price sort | 35.46 ms | 32.69 ms | 48.95 ms |
| Category | 123.14 ms | 105.53 ms | 146.31 ms |
| Host | 41.31 ms | 37.21 ms | 57.49 ms |
| Location prefix | 59.60 ms | 52.35 ms | 85.95 ms |

*These are client-observed Atlas round-trip timings, not pure database execution times.*

## 4. HTTP Load Testing

Endpoint: `GET /listings`

Tool: Autocannon

| Connections | Requests | Avg Latency | Throughput |
|---:|---:|---:|---:|
| 1 | 100 | 232.32 ms | 4.17 req/s |
| 10 | 100 | 768.66 ms | 11.12 req/s |
| 25 | 250 | 1,598.58 ms | 13.89 req/s |
| 50 | 500 | 3,241.60 ms | 13.87 req/s |

### Observations

- Throughput plateaued around 14 requests per second at higher concurrency.
- Average latency increased significantly as concurrency increased.
- At 50 concurrent connections, P99 latency reached 8,294 ms.
- One timeout was reported during the 500-request test.

These results indicate a performance bottleneck under higher concurrency. Further profiling is needed to identify its exact cause.

## 5. Key Takeaways

- Added normalized fields for efficient prefix-based search.
- Implemented MongoDB indexes for frequently used query patterns.
- Reduced documents examined by up to 98% across tested query patterns.
- Benchmarked database round-trip latency and HTTP endpoint behavior under different concurrency levels.
- Identified high-concurrency latency as an area for future optimization.

## 6. Benchmark Environment

- Application: Node.js + Express.js
- Database: MongoDB Atlas
- Dataset: 1,000 listings
- Load testing tool: Autocannon 9.0.0
- Endpoint: `/listings`
- Environment: Local Express server connected to MongoDB Atlas

*Benchmark figures are environment- and dataset-dependent and should not be interpreted as production capacity guarantees.*