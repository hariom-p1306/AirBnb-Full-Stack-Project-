
const path = require("path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const { faker } = require("@faker-js/faker");

// Load only test environment variables.
dotenv.config({
  path: path.join(__dirname, "../.env.test"),
  override: true,
});

const User = require("../models/user");
const Listing = require("../models/listing");

const TEST_DB_URL = process.env.TEST_DB_URL;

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
  if (!TEST_DB_URL) {
    throw new Error("TEST_DB_URL missing from .env.test");
  }

  const parsedUrl = new URL(TEST_DB_URL);
  const databaseName = parsedUrl.pathname.replace("/", "");

  if (
    parsedUrl.hostname !== "127.0.0.1" ||
    parsedUrl.port !== "27018" ||
    databaseName !== "airbnb_test"
  ) {
    throw new Error(
      "Safety check failed: Only local airbnb_test database is allowed."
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
    }

    hosts.push(host);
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
    title: `${faker.helpers.arrayElement([
      "Peaceful",
      "Luxury",
      "Modern",
      "Beautiful",
      "Cozy",
      "Premium",
    ])} ${category} Stay ${index + 1}`,

    description:
      `${faker.lorem.sentences(3)} ` +
      "This is a synthetic StayEase test listing created for search and performance benchmarking.",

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

  console.log("Connecting to isolated test database...");

  await mongoose.connect(TEST_DB_URL);

  if (mongoose.connection.name !== "airbnb_test") {
    throw new Error("Connected database is not airbnb_test.");
  }

  console.log("Connected to:", mongoose.connection.name);

  const images = loadImages();

  console.log(`Cloudinary images loaded: ${images.length}`);

  const hosts = await createHosts();

  const existingCount = await Listing.countDocuments({
    title: /^Synthetic StayEase Test Listing/,
  });

  if (existingCount > 0) {
    throw new Error(
      `Found ${existingCount} previous synthetic listings. ` +
      "Stopping to prevent duplicate seeding."
    );
  }

  const listings = Array.from(
    { length: LISTING_COUNT },
    (_, index) => ({
      ...createListing(index, hosts, images),
      title: `Synthetic StayEase Test Listing ${index + 1}`,
    })
  );

  await Listing.insertMany(listings, { ordered: true });

  console.log("Synthetic seeding completed.");
  console.log(`Hosts: ${hosts.length}`);
  console.log(`Listings inserted: ${listings.length}`);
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
