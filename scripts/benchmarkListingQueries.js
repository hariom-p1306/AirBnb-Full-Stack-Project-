require("dotenv").config({ path: ".env.test", override: true });
const mongoose = require("mongoose");
const Listing = require("../models/listing");
async function runBenchmark() {
  try {
    const dbUrl = process.env.TEST_DB_URL;
    if (!dbUrl) throw new Error("TEST_DB_URL missing");
    const parsedUrl = new URL(dbUrl);
    if (
      parsedUrl.hostname !== "127.0.0.1" ||
      parsedUrl.port !== "27018" ||
      parsedUrl.pathname !== "/airbnb_test"
    ) {
      throw new Error("Safety check failed: refusing non-test database");
    }
    await mongoose.connect(dbUrl);
    console.log("Connected to:", mongoose.connection.name);
    const sampleListing = await Listing.findOne().select("owner category price");
    if (!sampleListing) throw new Error("No test listings found");
    const tests = [
      {
        name: "Homepage - latest listings",
        query: Listing.find({}).sort({ createdAt: -1 }),
      },
      {
        name: "Category - Trending",
        query: Listing.find({ category: "Trending" }).sort({ createdAt: -1 }),
      },
      {
        name: "Price sorting - ascending",
        query: Listing.find({}).sort({ price: 1 }),
      },
      {
        name: "Host listings",
        query: Listing.find({ owner: sampleListing.owner }).sort({ createdAt: -1 }),
      },
    ];
    for (const test of tests) {
      const result = await test.query.explain("executionStats");
      console.log("\n==================================");
      console.log(test.name);
      console.log("==================================");
      console.log("Returned:", result.executionStats.nReturned);
      console.log("Documents examined:", result.executionStats.totalDocsExamined);
      console.log("Index keys examined:", result.executionStats.totalKeysExamined);
      console.log("Execution time (ms):", result.executionStats.executionTimeMillis);
      console.log("Winning plan:", JSON.stringify(result.queryPlanner.winningPlan, null, 2));
    }
  } catch (error) {
    console.error("Benchmark error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}
runBenchmark();
