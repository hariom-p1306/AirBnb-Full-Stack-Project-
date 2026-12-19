# StayEase: Synthetic Data Generation & Database Optimization

## 1. Overview

As part of the StayEase Airbnb-style marketplace project, I built a synthetic dataset and used it to test listing management, search queries, pagination, and MongoDB query performance.

The objective was to test the application with a larger dataset and understand how database indexes can reduce unnecessary document scanning.

**Important:** All generated listings and host accounts are synthetic test data. They do not represent real users or actual marketplace activity.

## 2. Synthetic Dataset

I generated the following test dataset:

| Metric | Value |
|---|---:|
| Synthetic host accounts | 30 |
| Synthetic property listings | 1,000 |
| Listing categories | 8 |
| Listings per category | 125 |
| Cloudinary-hosted images | 47 |
| Images reused across listings | Yes |
| Database | MongoDB |
| Test database | `airbnb_test` |

### Data generation approach

- Used `@faker-js/faker` to generate realistic-looking test data.
- Created synthetic host accounts using the existing user model and authentication setup.
- Generated listings across eight categories with different property details.
- Associated listings with synthetic host accounts.
- Used Cloudinary-hosted images sourced from Wikimedia Commons.
- Preserved image attribution metadata, including author, licence, licence URL, and source URL.

### Why synthetic data?

A small dataset is not always sufficient to test marketplace queries and pagination properly. A larger dataset helps evaluate query behavior and identify database optimization opportunities.

## 3. Image Management

Instead of uploading random images without source information, I used Wikimedia Commons image metadata and uploaded selected images to Cloudinary.

The image records preserve:

- Image author
- Licence information
- Licence URL
- Original source URL
- Cloudinary image URL

A total of 47 images were uploaded successfully and reused across the synthetic listings.

This approach keeps image hosting separate from the application server and preserves attribution information.

## 4. Database Isolation and Safety

I used a separate local MongoDB instance for synthetic data testing.

**Test database:** `airbnb_test`  
**Connection:** Local MongoDB on port `27018`

The seeder script includes a safety guard to restrict execution to the intended local test database.

This separation prevents synthetic test data from being inserted into the production database.

## 5. MongoDB Index Optimization

I examined the listing query patterns and created four indexes:

| Index | Purpose |
|---|---|
| `{ createdAt: -1 }` | Recent listings and date sorting |
| `{ category: 1, createdAt: -1 }` | Category filtering with date sorting |
| `{ price: 1 }` | Price-based sorting and filtering |
| `{ owner: 1, createdAt: -1 }` | Host-specific listing queries |

The goal was to help MongoDB locate relevant records without scanning the entire collection for every query.

## 6. Benchmark Results

I compared query execution statistics before and after creating indexes.

The main metric was `totalDocsExamined`, which indicates how many documents MongoDB examined while executing a query.

| Query | Before | After | Reduction |
|---|---:|---:|---:|
| Category query | 1,000 | 125 | 87.5% |
| Host query | 1,000 | 34 | 96.6% |

### Interpretation

- The category index reduced examined documents from 1,000 to 125.
- The host index reduced examined documents from 1,000 to 34.
- Homepage and price-sort queries still examined all 1,000 documents in the tested workload because the query returned all records.
- Indexes helped with sorting, but they did not eliminate the need to examine documents when the complete result set was requested.

**Note:** These are document-examination improvements, not claims of equivalent percentage reductions in response time. The benchmark was conducted on a local test database.

## 7. Pagination Implementation

I implemented server-side pagination in the listing controller.

The implementation uses:

- `countDocuments()` to calculate the total number of matching listings.
- `skip()` to move to the requested page.
- `limit(20)` to restrict each page to 20 listings.
- Sorting by creation date with `_id` as a tie-breaker.
- Pagination metadata passed to the EJS view.

The controller provides:

- `currentPage`
- `totalPages`
- `totalListings`

This avoids rendering all listings on a single page and provides a more manageable browsing experience.

## 8. Interview Explanation

### Question: How did you test StayEase with 1,000 listings?

**Answer:**

"I generated a synthetic dataset of 1,000 property listings and 30 host accounts using Faker. I distributed the listings across eight categories, with 125 listings in each category. I used a separate local MongoDB test database to keep the generated data isolated from production. I also integrated Cloudinary-hosted images and preserved their attribution metadata."

### Question: Why did you create MongoDB indexes?

**Answer:**

"I analyzed the listing query patterns and identified category-based filtering, host-specific listing retrieval, date sorting, and price sorting as important operations. I created indexes based on these query patterns to reduce unnecessary document scanning and improve query efficiency."

### Question: What improvement did you observe?

**Answer:**

"In my local benchmark, the category query's examined documents decreased from 1,000 to 125, which is an 87.5% reduction. The host-specific query decreased from 1,000 to 34 documents examined, which is a 96.6% reduction."

### Question: Did indexing improve every query?

**Answer:**

"Not every query showed a reduction in documents examined. For example, when retrieving all 1,000 listings for homepage or price sorting, MongoDB still needed to examine the full result set. The indexes helped with sorting, but pagination and limiting the result set are also important."

### Question: Why did you use pagination?

**Answer:**

"Returning a large number of listings at once is inefficient for a marketplace. I implemented server-side pagination with a page size of 20, using skip and limit, and passed pagination metadata to the view. This allows users to browse listings in smaller batches."

### Question: How did you protect production data?

**Answer:**

"I used a separate local MongoDB test database and added a safety check in the seeder script so that it only runs against the intended local test database. This keeps synthetic test data isolated from production."

## 9. Key Technical Takeaways

Through this work, I practiced:

- Synthetic data generation with Faker.
- MongoDB schema and index design.
- Query analysis using execution statistics.
- Server-side pagination with Mongoose.
- Cloudinary image hosting.
- Image attribution metadata management.
- Safe database seeding and test-data isolation.
- Benchmarking database query behavior.

## 10. Important Interview Notes

Be precise when describing the implementation:

- Say **1,000 synthetic listings**, not 1,000 real properties.
- Say **47 unique hosted images reused across listings**, not 1,000 unique images.
- Describe the 87.5% and 96.6% figures as reductions in documents examined.
- Do not claim that every query became faster by those percentages.
- Explain why pagination and indexes solve related but different problems.