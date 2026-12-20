
const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config({
  path: path.join(__dirname, "../.env"),
});

const Listing = require("../models/listing");

const DB_URL = process.env.ATLASDB_URL;
const EXPECTED_HOST = "cluster0.poca1nv.mongodb.net";
const EXPECTED_DATABASE = "airbnb_demo";

// Match generated StayEase demo listing titles.
const DEMO_TITLE_PATTERN = /· Stay \d+$/;

async function verify() {
  if (!DB_URL) {
    throw new Error("ATLASDB_URL missing from .env");
  }

  const url = new URL(DB_URL);

  if (
    url.hostname !== EXPECTED_HOST ||
    url.pathname.replace(/^\/+/, "") !== EXPECTED_DATABASE
  ) {
    throw new Error("Safety check failed: wrong database.");
  }

  await mongoose.connect(DB_URL);

  if (mongoose.connection.name !== EXPECTED_DATABASE) {
    throw new Error("Unexpected database. Stopping.");
  }

  const filter = {
    title: DEMO_TITLE_PATTERN,
  };

  const totalListings = await Listing.countDocuments(filter);
  const uniqueTitles = (await Listing.distinct("title", filter)).length;

  console.log("\nStayEase Demo Data Verification");
  console.log("--------------------------------");
  console.log({
    totalListings,
    uniqueTitles,
    duplicateTitles: totalListings - uniqueTitles,
  });

  if (totalListings !== 1000 || uniqueTitles !== totalListings) {
    throw new Error("Demo listing verification failed.");
  }

  console.log("\nVerification successful!");
}

verify()
  .catch((error) => {
    console.error("Verification failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
