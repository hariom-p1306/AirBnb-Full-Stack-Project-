const path = require("path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config({ path: path.join(__dirname, "../.env") });
const Listing = require("../models/listing");
const DB_URL = process.env.ATLASDB_URL;
const styles = {
  Trending: ["Charming", "Beautiful", "Stylish", "Scenic", "Memorable"],
  Rooms: ["Cozy", "Comfortable", "Welcoming", "Peaceful", "Modern"],
  "Iconic Cities": ["Historic", "Elegant", "Central", "Vibrant", "Classic"],
  Mountain: ["Alpine", "Scenic", "Serene", "Rustic", "Mountain View"],
  "Amazing Pools": ["Refreshing", "Luxury", "Relaxing", "Tropical", "Sunny"],
  Camping: ["Outdoor", "Nature", "Adventure", "Wilderness", "Rustic"],
  Farms: ["Countryside", "Rural", "Green", "Peaceful", "Farmhouse"],
  Boats: ["Coastal", "Waterfront", "Seaside", "Maritime", "Ocean View"],
};
const types = {
  Trending: ["Getaway", "Retreat", "Escape", "Holiday Home", "Travel Stay"],
  Rooms: ["Private Room", "Guest Room", "City Room", "Stay", "Hideaway"],
  "Iconic Cities": ["City Escape", "Urban Stay", "City Retreat", "Hideaway", "Getaway"],
  Mountain: ["Mountain Retreat", "Nature Escape", "Hill Stay", "Alpine Hideaway", "Scenic Retreat"],
  "Amazing Pools": ["Poolside Escape", "Holiday Retreat", "Leisure Stay", "Resort Hideaway", "Relaxing Getaway"],
  Camping: ["Outdoor Escape", "Nature Retreat", "Adventure Stay", "Camp Retreat", "Wilderness Stay"],
  Farms: ["Farm Stay", "Country Retreat", "Rural Escape", "Countryside Stay", "Nature Hideaway"],
  Boats: ["Waterfront Escape", "Coastal Retreat", "Seaside Stay", "Boat Getaway", "Ocean Hideaway"],
};
async function main() {
  if (!DB_URL) throw new Error("ATLASDB_URL missing.");
  const url = new URL(DB_URL);
  if (url.hostname !== "cluster0.poca1nv.mongodb.net" ||
      url.pathname.replace(/^\/+/, "") !== "airbnb_demo") {
    throw new Error("Safety check failed: wrong database.");
  }
  await mongoose.connect(DB_URL);
  if (mongoose.connection.name !== "airbnb_demo") {
    throw new Error("Unexpected database. Stopping.");
  }
  const listings = await Listing.find({
    title: /^Synthetic StayEase Test Listing \d+$/
  }).sort({ title: 1 });
  if (listings.length !== 1000) {
    throw new Error(`Expected 1000 listings, found ${listings.length}.`);
  }
  const updates = listings.map((listing) => {
    const number = Number(listing.title.match(/(\d+)$/)[1]);
    const index = number - 1;
    const categoryStyles = styles[listing.category];
    const categoryTypes = types[listing.category];
    if (!categoryStyles || !categoryTypes) {
      throw new Error(`Unknown category: ${listing.category}`);
    }
    const style = categoryStyles[index % 5];
    const type = categoryTypes[Math.floor(index / 5) % 5];
    const title = `${style} ${type} in ${listing.location} · Stay ${String(number).padStart(3, "0")}`;
    return {
      updateOne: {
        filter: { _id: listing._id },
        update: { $set: { title } }
      }
    };
  });
  const generatedTitles = updates.map(
    item => item.updateOne.update.$set.title
  );
  if (new Set(generatedTitles).size !== 1000) {
    throw new Error("Duplicate titles detected. Nothing updated.");
  }
  const result = await Listing.bulkWrite(updates, { ordered: true });
  console.log("Titles updated:", result.modifiedCount);
  console.log("Unique titles generated:", new Set(generatedTitles).size);
}
main()
  .catch(error => {
    console.error("Update failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
