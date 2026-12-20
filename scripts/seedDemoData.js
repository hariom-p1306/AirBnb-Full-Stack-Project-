
const path = require("path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const { faker } = require("@faker-js/faker");

// Load Atlas connection from project .env.
dotenv.config({
  path: path.join(__dirname, "../.env"),
});

const User = require("../models/user");
const Listing = require("../models/listing");

const DEMO_DB_URL = process.env.ATLASDB_URL;

const EXPECTED_HOST = "cluster0.poca1nv.mongodb.net";
const EXPECTED_DATABASE = "airbnb_demo";

const HOST_COUNT = 30;
const LISTING_COUNT = 1000;

const CATEGORIES = [
  "Trending",
  "Rooms",
  "Iconic Cities",
  "Mountain",
  "Amazing Pools",
  "Camping",
  "Farms",
  "Boats",
];

const LOCATIONS = [
  { location: "Manali", country: "India" },
  { location: "Goa", country: "India" },
  { location: "Jaipur", country: "India" },
  { location: "Rishikesh", country: "India" },
  { location: "Shimla", country: "India" },
  { location: "Udaipur", country: "India" },
  { location: "Dehradun", country: "India" },
  { location: "Mussoorie", country: "India" },
  { location: "Bali", country: "Indonesia" },
  { location: "Phuket", country: "Thailand" },
  { location: "Dubai", country: "UAE" },
  { location: "London", country: "United Kingdom" },
];

const IMAGE_FILES = [
  "cloudinary-pilot-results.json",
  "cloudinary-remaining-results.json",
];

function validateDatabaseUrl() {
  if (!DEMO_DB_URL) {
    throw new Error("ATLASDB_URL missing from .env");
  }

  const parsedUrl = new URL(DEMO_DB_URL);
  const databaseName = parsedUrl.pathname.replace(/^\/+/, "");

  if (
    parsedUrl.hostname !== EXPECTED_HOST ||
    databaseName !== EXPECTED_DATABASE
  ) {
    throw new Error(
      "Safety check failed: Only airbnb_demo on the approved Atlas cluster is allowed."
    );
  }
}

function loadImages() {
  const images = IMAGE_FILES.flatMap((file) => {
    const filePath = path.join(__dirname, "../data", file);
    return require(filePath);
  });

  if (!images.length) {
    throw new Error("No Cloudinary images found.");
  }

  const validImages = images.filter(
    (item) =>
      item.image?.url &&
      item.image?.filename &&
      item.image?.attribution?.author &&
      item.image?.attribution?.license &&
      item.image?.attribution?.licenseUrl &&
      item.image?.attribution?.sourceUrl
  );

  if (validImages.length !== images.length) {
    throw new Error("Some images are missing attribution metadata.");
  }

  return validImages;
}

async function createHosts() {
  const hosts = [];

  for (let i = 1; i <= HOST_COUNT; i++) {
    const username = `stayease_host_${String(i).padStart(3, "0")}`;
    const email = `${username}@stayease.test`;

    let host = await User.findOne({ username });

    if (!host) {
      const newUser = new User({
        username,
        email,
      });

      host = await User.register(
        newUser,
        `StayEaseTest@${String(i).padStart(3, "0")}Secure`
      );

      console.log(`Created host: ${username}`);
    } else if (host.email !== email) {
      throw new Error(
        `Unexpected existing account for ${username}. Seeding stopped.`
      );
    } else {
      console.log(`Reusing host: ${username}`);
    }

    hosts.push(host);
  }

  if (hosts.length !== HOST_COUNT) {
    throw new Error(
      `Host verification failed. Expected ${HOST_COUNT}, found ${hosts.length}.`
    );
  }

  console.log(`Hosts ready: ${hosts.length}`);

  return hosts;
}

function createListing(index, hosts, images) {
  const category = CATEGORIES[index % CATEGORIES.length];

  const categoryImages = images.filter(
    (item) => item.category === category
  );

  const selectedImage =
    categoryImages.length > 0
      ? faker.helpers.arrayElement(categoryImages)
      : faker.helpers.arrayElement(images);

  const place = faker.helpers.arrayElement(LOCATIONS);

  return {
    title: `Synthetic StayEase Test Listing ${index + 1}`,

    description:
      `${faker.lorem.sentences(3)} ` +
      "This is a synthetic StayEase demo listing created for demonstration and performance testing.",

    image: {
      url: selectedImage.image.url,
      filename: selectedImage.image.filename,
      attribution: selectedImage.image.attribution,
    },

    price: faker.number.int({ min: 800, max: 15000 }),

    location: place.location,
    country: place.country,
    category,

    owner: hosts[index % hosts.length]._id,
  };
}

async function seed() {
  validateDatabaseUrl();

  console.log("Connecting to dedicated Atlas demo database...");

  await mongoose.connect(DEMO_DB_URL);

  if (mongoose.connection.name !== EXPECTED_DATABASE) {
    throw new Error("Connected database is not airbnb_demo.");
  }

  console.log("Connected to:", mongoose.connection.name);

  // Safety: allow only existing synthetic hosts and no listings.
  const existingUsers = await User.countDocuments();
  const existingListings = await Listing.countDocuments();

  const existingSyntheticHosts = await User.countDocuments({
    username: /^stayease_host_\d{3}$/,
  });

  if (
    existingListings > 0 ||
    existingUsers !== existingSyntheticHosts ||
    existingSyntheticHosts > HOST_COUNT
  ) {
    throw new Error(
      `Safety check failed. Users: ${existingUsers}, ` +
      `Synthetic hosts: ${existingSyntheticHosts}, ` +
      `Listings: ${existingListings}. Seeding stopped.`
    );
  }

  console.log(`Existing synthetic hosts: ${existingSyntheticHosts}`);

  const images = loadImages();

  console.log(`Cloudinary images loaded: ${images.length}`);

  // Reuse existing hosts and create missing hosts.
  const hosts = await createHosts();

  const listings = Array.from(
    { length: LISTING_COUNT },
    (_, index) => createListing(index, hosts, images)
  );

  await Listing.insertMany(listings, { ordered: true });

  const finalCount = await Listing.countDocuments();

  if (finalCount !== LISTING_COUNT) {
    throw new Error(
      `Listing verification failed. Expected ${LISTING_COUNT}, found ${finalCount}.`
    );
  }

  console.log("\nSynthetic demo seeding completed successfully.");
  console.log(`Hosts ready: ${hosts.length}`);
  console.log(`Listings inserted: ${finalCount}`);
  console.log(`Images available: ${images.length}`);
  console.log(`Database: ${mongoose.connection.name}`);
}

seed()
  .catch((error) => {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
