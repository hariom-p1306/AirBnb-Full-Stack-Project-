# StayEase: Synthetic Data Generation & Database Optimization

## Overview

As part of **StayEase**, an Airbnb-style accommodation marketplace, I built a synthetic dataset to evaluate listing management, database queries, pagination, and MongoDB query execution behavior.

The objective was to move beyond testing with a small number of records and understand how an application behaves with a larger dataset. I also explored MongoDB indexing and compared query execution statistics before and after index creation.

This work covered:

- Synthetic data generation using Faker.
- MongoDB data modeling and host-listing relationships.
- Cloudinary image hosting and attribution management.
- Database isolation and safe data seeding.
- MongoDB index optimization.
- Query execution analysis.
- Server-side pagination.

> **Data Disclaimer:** All generated listings and host accounts are synthetic test data. They do not represent real users, properties, bookings, or actual marketplace activity.

---

## 1. Synthetic Dataset

I generated a dataset containing 1,000 synthetic property listings and 30 synthetic host accounts.

### Dataset Summary

| Metric | Value |
|---|---:|
| Synthetic host accounts | 30 |
| Synthetic property listings | 1,000 |
| Listing categories | 8 |
| Listings per category | 125 |
| Unique hosted images | 47 |
| Image hosting | Cloudinary |
| Database | MongoDB |
| Local test database | `airbnb_test` |
| Live demo database | `airbnb_demo` |

The listings were distributed evenly across eight categories:

- Trending
- Rooms
- Iconic Cities
- Mountain
- Amazing Pools
- Camping
- Farms
- Boats

Each category contains 125 synthetic listings.

### Data Generation Approach

I used `@faker-js/faker` to generate varied test data rather than manually creating hundreds of records.

The generation process involved:

1. Creating synthetic host accounts using the existing user model and authentication setup.
2. Generating listing information such as titles, descriptions, prices, locations, and countries.
3. Distributing listings across eight categories.
4. Associating listings with synthetic hosts through MongoDB ObjectIds.
5. Storing image references and attribution metadata.
6. Inserting the generated records into the intended test database.

### Why Synthetic Data?

Testing a marketplace with only a small number of records does not provide enough variety to evaluate filtering, pagination, and database query behavior.

A larger synthetic dataset makes it possible to:

- Test category-based listing queries.
- Evaluate host-specific listing retrieval.
- Examine sorting and filtering behavior.
- Test pagination across multiple pages.
- Compare MongoDB query execution statistics.
- Identify opportunities for database optimization.

---

## 2. Synthetic Data Generation Architecture

The overall data generation and application flow can be represented as follows:

```mermaid
flowchart TD
    A["@faker-js/faker"] --> B["Synthetic Data Generator"]
    B --> C["30 Synthetic Host Accounts"]
    B --> D["1,000 Synthetic Listings"]
    C --> D

    E["Wikimedia Commons"] --> F["Cloudinary Image Hosting"]
    F --> D

    D --> G["MongoDB"]
    G --> H["MongoDB Indexes"]
    H --> I["Query Execution Analysis"]
    I --> J["Server-side Pagination"]
    J --> K["StayEase Application"]
```

The generated listing records reference synthetic host accounts through their ObjectIds, maintaining the relationship between hosts and their listings.

---

## 3. Image Management with Cloudinary

Instead of using image URLs without source information, I selected images from Wikimedia Commons and uploaded them to Cloudinary.

A total of **47 unique images** were uploaded and reused across the synthetic listings.

### Image Management Process

1. Selected images from Wikimedia Commons.
2. Collected their source and licensing information.
3. Uploaded the selected images to Cloudinary.
4. Stored the resulting Cloudinary URLs in listing records.
5. Preserved image attribution metadata.

### Attribution Metadata

The image records preserve:

- Image author.
- Licence information.
- Licence URL.
- Original source URL.
- Cloudinary image URL.

### Why Cloudinary?

Using Cloudinary separates image storage and delivery from the application server.

It also provides a centralized way to manage hosted images while keeping source attribution information available in the listing records.

> **Note:** The 47 images are unique hosted images reused across listings, not 1,000 individually uploaded images.

---

## 4. Database Isolation and Environment Management

I maintained separate database environments for local testing and the deployed demo application.

| Environment | Database | Purpose |
|---|---|---|
| Local testing | `airbnb_test` | Synthetic data generation and query benchmarking |
| Live demo | `airbnb_demo` | Serving synthetic listings through the deployed application |

### Local Test Database

The original synthetic dataset and performance benchmarking were conducted using a separate local MongoDB instance.

- Database: `airbnb_test`
- Connection: Local MongoDB
- Port: `27018`

The seeder script included a database safety guard to restrict execution to the intended local test database.

This helped prevent accidental insertion of synthetic test data into an unintended database.

### Live Demo Database

For the deployed application, I used MongoDB Atlas with a dedicated database named `airbnb_demo`.

The live demo database contains the synthetic listing dataset used by the deployed StayEase application.

I kept the local benchmarking environment separate from the live demo database so that test-data generation and deployed application data management could be handled independently.

---

## 5. MongoDB Index Optimization

I examined the listing query patterns and created four indexes based on common application operations.

### Index Design

| Index | Intended Query Pattern |
|---|---|
| `{ createdAt: -1 }` | Recent listings and date-based sorting |
| `{ category: 1, createdAt: -1 }` | Category filtering with date sorting |
| `{ price: 1 }` | Price-based filtering and sorting |
| `{ owner: 1, createdAt: -1 }` | Host-specific listing retrieval with date sorting |

### Why These Indexes?

**1. CreatedAt Index**

Helps support queries that retrieve recent listings and sort records by creation date.

**2. Category and CreatedAt Compound Index**

Supports category-based filtering combined with creation-date sorting.

**3. Price Index**

Provides an index for price-based filtering and sorting operations.

**4. Owner and CreatedAt Compound Index**

Supports retrieving listings belonging to a particular host, with creation-date sorting.

The indexes were selected based on the listing query patterns examined in the application.

---

## 6. MongoDB Query Performance Benchmarking

To understand the impact of indexing, I compared MongoDB query execution statistics before and after creating indexes.

The benchmark was conducted against the local synthetic test dataset.

### Benchmark Metric

The primary metric was:

`totalDocsExamined`

It represents the number of documents MongoDB examined while executing a query.

I used MongoDB's `explain("executionStats")` to inspect query execution statistics.

Other useful execution details include:

- `totalKeysExamined`: Number of index keys examined.
- `executionStages`: Stages involved in query execution.
- `IXSCAN`: Indicates index-based scanning.
- `COLLSCAN`: Indicates collection scanning.

### Benchmark Results

| Query | Before Indexing | After Indexing | Reduction |
|---|---:|---:|---:|
| Category query | 1,000 | 125 | 87.5% |
| Host-specific query | 1,000 | 34 | 96.6% |

### Results Interpretation

**Category Query**

The number of examined documents decreased from 1,000 to 125 after indexing.

This represents an 87.5% reduction in documents examined.

**Host-Specific Query**

The number of examined documents decreased from 1,000 to 34.

This represents a 96.6% reduction in documents examined.

**Homepage and Price-Sort Queries**

In the tested workload, queries that requested the complete 1,000-record result set still examined all 1,000 documents.

Indexes can help with filtering and sorting, but retrieving the complete result set still requires processing the requested records.

### Important Benchmark Limitation

These percentages represent reductions in `totalDocsExamined`, not equivalent reductions in response time.

Query performance can also depend on factors such as:

- Number of index keys examined.
- Query execution plan.
- Dataset size.
- Memory and storage behavior.
- Network latency.
- Whether the query returns all matching records or a limited result set.

The benchmark results describe the observed behavior of the local test workload and should not be interpreted as universal performance guarantees.

---

## 7. Server-Side Pagination

I implemented server-side pagination in the listing controller to avoid returning all listings in a single response.

The implementation uses Mongoose query methods:

- `countDocuments()` to calculate the total number of matching listings.
- `skip()` to skip records belonging to previous pages.
- `limit(20)` to restrict the number of records returned per page.
- Sorting by creation date with `_id` as a tie-breaker.

### Pagination Calculation

The number of records to skip is calculated using:

```javascript
const skip = (page - 1) * limit;
```

With a page size of 20:

| Page | Skip | Limit |
|---|---:|---:|
| 1 | 0 | 20 |
| 2 | 20 | 20 |
| 3 | 40 | 20 |
| 4 | 60 | 20 |

The total number of pages is calculated using:

```javascript
const totalPages = Math.ceil(totalListings / limit);
```

For 1,000 listings with a page size of 20, the application supports 50 pages.

### Pagination Metadata

The controller passes the following information to the EJS view:

- `currentPage`
- `totalPages`
- `totalListings`

This allows the frontend to display the current page, total page count, and navigation controls.

### Why Server-Side Pagination?

Returning a large collection of listings at once increases the amount of data transferred and rendered.

Server-side pagination helps by:

- Limiting the number of records returned per request.
- Reducing the amount of listing data rendered on each page.
- Providing structured navigation through the dataset.
- Making browsing more manageable as the dataset grows.

**Indexing and pagination solve different problems:** indexing helps MongoDB locate and sort records efficiently, while pagination limits the number of records returned to the application.

---

## 8. Data Verification and Integrity

After generating the synthetic dataset, I verified the listing count and category distribution.

For the live demo database, I also updated the generated listing descriptions and titles to make the demo content more readable.

### Live Demo Dataset Verification

| Verification | Result |
|---|---:|
| Total listings | 1,000 |
| Unique listing titles | 1,000 |
| Duplicate listing titles | 0 |

The title uniqueness check was performed against the MongoDB database using Mongoose's `distinct()` method.

The synthetic listing descriptions were also updated with destination- and category-oriented content.

These content updates did not require regenerating the dataset.

---

## 9. Technical Challenges and Learnings

### Challenge 1: Testing with a Larger Dataset

A small number of listings was insufficient for evaluating pagination and query behavior across multiple pages.

**Approach:** Generated 1,000 synthetic listings distributed across eight categories.

### Challenge 2: Database Safety

Synthetic data should not accidentally be inserted into the wrong database.

**Approach:** Used a separate local MongoDB test database and added database validation checks to the seeder script.

### Challenge 3: Query Efficiency

Some listing queries examined more documents than necessary.

**Approach:** Analyzed query execution statistics and created indexes based on common query patterns.

### Challenge 4: Large Listing Responses

Returning all listings in one response is not suitable for a growing marketplace.

**Approach:** Implemented server-side pagination using `countDocuments()`, `skip()`, and `limit()`.

### Challenge 5: Image Source Management

Using hosted images without retaining their original source information makes attribution difficult.

**Approach:** Preserved author, licence, licence URL, and source URL metadata alongside Cloudinary image URLs.

---

## 10. Interview Questions and Answers

### Q1. How did you generate 1,000 listings?

I used `@faker-js/faker` to generate synthetic listing information and created 30 synthetic host accounts using the existing user model.

I distributed the 1,000 listings across eight categories, with 125 listings per category. Each listing was associated with a synthetic host through its MongoDB ObjectId.

I also integrated 47 Cloudinary-hosted images and reused them across the generated listings.

### Q2. Why did you use synthetic data?

I wanted to test the application with a larger dataset without manually creating hundreds of records or depending on real user data.

Synthetic data allowed me to evaluate category filtering, host-specific queries, pagination, and database query execution behavior.

### Q3. Why did you create MongoDB indexes?

I analyzed common listing query patterns, including category filtering, host-specific retrieval, date sorting, and price sorting.

I created indexes to help MongoDB locate relevant records and reduce unnecessary document examination.

### Q4. How did you measure the improvement?

I used MongoDB's `explain("executionStats")` and compared `totalDocsExamined` before and after creating indexes.

The category query decreased from 1,000 examined documents to 125, while the host-specific query decreased from 1,000 to 34.

### Q5. Did indexing improve every query?

No. Not every query showed a reduction in documents examined.

For example, when the tested query requested the complete set of 1,000 listings, MongoDB still examined all 1,000 documents.

Indexes can improve filtering and sorting behavior, but they do not eliminate the work required to return a complete result set.

### Q6. Why did you implement pagination?

Returning all listings in a single response is inefficient for a marketplace.

I implemented server-side pagination with a page size of 20 using `skip()` and `limit()`. I also used `countDocuments()` to calculate pagination metadata.

### Q7. How did you protect production data?

I used a separate local MongoDB database for synthetic data generation and benchmarking.

The seeder included a database safety check to prevent it from running against an unintended database.

For the deployed demo, I used a separate MongoDB Atlas database named `airbnb_demo`.

### Q8. Are these 1,000 real properties?

No. They are synthetic test listings generated for development, demonstration, and performance testing. They do not represent actual properties or real marketplace activity.

### Q9. Why did you use Cloudinary?

Cloudinary allows images to be hosted separately from the application server. I used it to store the selected images and retained attribution information from their original Wikimedia Commons sources.

### Q10. What is the difference between indexing and pagination?

Indexing helps MongoDB locate matching records and support sorting efficiently.

Pagination controls how many records are returned to the application in a single request.

They address different aspects of query and application performance.

---

## 11. Key Technical Takeaways

Through this work, I gained practical experience with:

- Synthetic data generation using Faker.
- MongoDB schema design and document relationships.
- Mongoose data insertion and retrieval.
- MongoDB index creation and query optimization.
- Query execution analysis using `explain("executionStats")`.
- Understanding `IXSCAN` and `COLLSCAN`.
- Server-side pagination using `skip()` and `limit()`.
- Cloudinary image hosting and attribution metadata.
- Database isolation and safe seeding.
- Data verification and uniqueness checks.
- Evaluating query behavior using a larger dataset.

---

## 12. Final Summary

The synthetic data and database optimization work helped extend StayEase beyond basic marketplace functionality.

By generating 1,000 synthetic listings and 30 host accounts, I was able to test listing queries and pagination with a larger dataset.

I also explored MongoDB indexing and observed substantial reductions in documents examined for category-based and host-specific queries in my local benchmark.

The implementation provided practical experience in data generation, database safety, query analysis, image management, and backend optimization.

**The main takeaway:** Building a marketplace involves more than implementing CRUD operations. It also requires understanding how data is generated, queried, organized, and delivered as the dataset grows.

---

> **Benchmark Disclaimer:** All benchmark figures in this document were observed on the local synthetic test database. They describe reductions in documents examined and should not be interpreted as response-time improvements or production performance guarantees.