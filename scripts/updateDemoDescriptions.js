
const path = require("path");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config({
  path: path.join(__dirname, "../.env"),
});

const Listing = require("../models/listing");

const DB_URL = process.env.ATLASDB_URL;

const categoryContent = {
  Trending: {
    intros: [
      "Discover a memorable getaway in",
      "Experience a refreshing escape in",
      "Make your next trip special with a stay in",
      "Explore a popular travel destination in",
      "Enjoy a change of scenery with this stay in",
    ],
    details: [
      "Perfect for travellers looking to explore the local atmosphere.",
      "A great starting point for discovering nearby attractions.",
      "An inviting option for a relaxed holiday experience.",
      "Ideal for guests who enjoy exploring new destinations.",
      "A destination-inspired stay for your next adventure.",
    ],
    endings: [
      "Plan your next memorable getaway here.",
      "Make this destination part of your travel story.",
      "Explore, unwind and enjoy your trip.",
      "Add a little adventure to your next holiday.",
      "Discover something new during your stay.",
    ],
  },

  Rooms: {
    intros: [
      "Enjoy a comfortable room experience in",
      "Make yourself at home during your visit to",
      "Discover a welcoming accommodation option in",
      "Choose a relaxing room stay in",
      "Experience a simple and pleasant getaway in",
    ],
    details: [
      "Designed as a convenient base for exploring the destination.",
      "A suitable choice for travellers who value a relaxed atmosphere.",
      "Enjoy the flexibility of having your own place during the trip.",
      "A welcoming option for a short holiday or city visit.",
      "Make the most of your time exploring the surrounding area.",
    ],
    endings: [
      "Settle in and enjoy your travel experience.",
      "Your next destination adventure starts here.",
      "Enjoy a pleasant break from your everyday routine.",
      "Make your trip comfortable and memorable.",
      "Discover the destination at your own pace.",
    ],
  },

  "Iconic Cities": {
    intros: [
      "Explore the character and charm of",
      "Experience the city atmosphere of",
      "Discover the highlights of",
      "Make your city escape memorable in",
      "Enjoy an exciting urban getaway in",
    ],
    details: [
      "A great choice for discovering local culture and city life.",
      "Explore the destination's unique atmosphere at your own pace.",
      "Enjoy the energy of a new city during your travels.",
      "Make time for sightseeing and discovering local experiences.",
      "A destination-inspired option for curious city explorers.",
    ],
    endings: [
      "Experience more of what the city has to offer.",
      "Create unforgettable memories on your city trip.",
      "Make every day of your visit an adventure.",
      "Discover the stories behind this destination.",
      "Enjoy your own little city escape.",
    ],
  },

  Mountain: {
    intros: [
      "Escape into the mountain atmosphere of",
      "Discover a peaceful getaway in",
      "Enjoy a scenic travel experience in",
      "Find inspiration in the landscapes of",
      "Take a break surrounded by the beauty of",
    ],
    details: [
      "A destination for travellers who enjoy scenic surroundings.",
      "Perfect for a refreshing break away from busy city life.",
      "Enjoy the charm of a mountain-inspired holiday.",
      "An inviting option for nature and adventure lovers.",
      "Take time to explore the beauty of the surrounding region.",
    ],
    endings: [
      "Slow down and enjoy the journey.",
      "Make your next escape a memorable one.",
      "Discover the beauty of travelling somewhere new.",
      "Let the destination inspire your next adventure.",
      "Enjoy a refreshing change of scenery.",
    ],
  },

  "Amazing Pools": {
    intros: [
      "Bring a refreshing holiday feeling to your trip in",
      "Discover a leisure-inspired getaway in",
      "Plan a relaxing escape in",
      "Enjoy a holiday atmosphere in",
      "Make room for relaxation during your visit to",
    ],
    details: [
      "A great destination for travellers seeking a laid-back experience.",
      "Enjoy a holiday mood while discovering the local area.",
      "An appealing option for a leisure-focused getaway.",
      "Make time to relax and enjoy your surroundings.",
      "A destination-inspired stay for your next break.",
    ],
    endings: [
      "Make your holiday all about enjoying the moment.",
      "Enjoy a refreshing break from your daily routine.",
      "Create special memories on your next getaway.",
      "Take a pause and enjoy your holiday.",
      "Make your next trip worth remembering.",
    ],
  },

  Camping: {
    intros: [
      "Discover an outdoor-inspired escape in",
      "Get closer to nature during your visit to",
      "Enjoy an adventurous getaway in",
      "Explore the outdoors around",
      "Find a different kind of travel experience in",
    ],
    details: [
      "A destination for guests who enjoy outdoor adventures.",
      "Perfect for exploring natural surroundings and local scenery.",
      "An inspiring choice for a nature-focused trip.",
      "Enjoy a break from the usual pace of everyday life.",
      "A memorable option for adventure-minded travellers.",
    ],
    endings: [
      "Pack your curiosity and enjoy the adventure.",
      "Make your next outdoor escape memorable.",
      "Discover a new side of travelling.",
      "Enjoy the journey and explore more.",
      "Let your next adventure begin here.",
    ],
  },

  Farms: {
    intros: [
      "Experience a countryside-inspired getaway in",
      "Enjoy a slower pace of travel in",
      "Discover the charm of a rural escape in",
      "Take a peaceful break in",
      "Explore a different side of",
    ],
    details: [
      "A destination for travellers who appreciate a quieter atmosphere.",
      "Enjoy the charm of exploring beyond busy city destinations.",
      "A refreshing option for a relaxed countryside-inspired trip.",
      "Take time to discover the local surroundings.",
      "An inviting idea for a peaceful holiday experience.",
    ],
    endings: [
      "Enjoy a change of pace on your next trip.",
      "Make time for a peaceful getaway.",
      "Discover the simple joys of travelling.",
      "Let the countryside inspire your journey.",
      "Enjoy a memorable break at your own pace.",
    ],
  },

  Boats: {
    intros: [
      "Discover a water-inspired getaway in",
      "Explore a different travel experience in",
      "Make your next escape memorable in",
      "Enjoy a destination with a coastal-inspired feel in",
      "Set your sights on an exciting trip to",
    ],
    details: [
      "An appealing destination for travellers who love water adventures.",
      "Explore the local atmosphere and enjoy a change of scenery.",
      "A travel-inspired option for your next getaway.",
      "Make time for discovering the destination and its surroundings.",
      "Enjoy a holiday experience with a different perspective.",
    ],
    endings: [
      "Make your next journey one to remember.",
      "Discover more during your time away.",
      "Enjoy the freedom of exploring somewhere new.",
      "Add a little adventure to your holiday.",
      "Start planning your next getaway.",
    ],
  },
};

function validateDatabase() {
  if (!DB_URL) {
    throw new Error("ATLASDB_URL missing from .env");
  }

  const url = new URL(DB_URL);
  const database = url.pathname.replace(/^\/+/, "");

  if (
    url.hostname !== "cluster0.poca1nv.mongodb.net" ||
    database !== "airbnb_demo"
  ) {
    throw new Error("Safety check failed: wrong database.");
  }
}

async function updateDescriptions() {
  validateDatabase();

  await mongoose.connect(DB_URL);

  console.log("Connected to:", mongoose.connection.name);

  if (mongoose.connection.name !== "airbnb_demo") {
    throw new Error("Unexpected database. Stopping.");
  }

  const listings = await Listing.find({
    title: /^Synthetic StayEase Test Listing \d+$/,
  });

  if (listings.length !== 1000) {
    throw new Error(
      `Expected 1000 demo listings, found ${listings.length}. Stopping.`
    );
  }

  const updates = listings.map((listing) => {
    const match = listing.title.match(/(\d+)$/);
    const number = Number(match[1]);
    const content = categoryContent[listing.category];

    if (!content) {
      throw new Error(`Unknown category: ${listing.category}`);
    }

    const index = number - 1;

    const intro = content.intros[index % 5];
    const detail = content.details[Math.floor(index / 5) % 5];
    const ending = content.endings[Math.floor(index / 25) % 5];

    const description =
      `${intro} ${listing.location}, ${listing.country}. ` +
      `${detail} ${ending}`;

    return {
      updateOne: {
        filter: { _id: listing._id },
        update: { $set: { description } },
      },
    };
  });

  const result = await Listing.bulkWrite(updates, {
    ordered: true,
  });

  console.log("Descriptions updated:", result.modifiedCount);
  console.log("Demo listings verified:", listings.length);
}

updateDescriptions()
  .catch((error) => {
    console.error("Update failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
