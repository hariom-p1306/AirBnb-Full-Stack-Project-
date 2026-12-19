require("dotenv").config({ path: ".env.test", override: true });
const mongoose = require("mongoose");
const Listing = require("../models/listing");
async function createIndexes() {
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
    const indexes = [
      {
        key: { createdAt: -1 },
        name: "createdAt_desc_idx",
      },
      {
        key: { category: 1, createdAt: -1 },
        name: "category_createdAt_idx",
      },
      {
        key: { price: 1 },
        name: "price_idx",
      },
      {
        key: { owner: 1, createdAt: -1 },
        name: "owner_createdAt_idx",
      },
    ];
    await Listing.collection.createIndexes(indexes);
    console.log("\nIndexes created successfully!");
    const existingIndexes = await Listing.collection.indexes();
    console.log("\nCurrent Listing indexes:");
    existingIndexes.forEach((index) => {
      console.log(index.name, index.key);
    });
  } catch (error) {
    console.error("Index creation error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}
createIndexes();
