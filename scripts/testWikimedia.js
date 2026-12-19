
const fs = require("fs");
const path = require("path");

const API_URL = "https://commons.wikimedia.org/w/api.php";

const ALLOWED_LICENSES = [
  "Public domain",
  "CC0",
  "CC BY 3.0",
  "CC BY 4.0",
  "CC BY-SA 3.0",
  "CC BY-SA 4.0"
];

// StayEase listing categories and Wikimedia search queries
const CATEGORIES = {
  Trending: "holiday rental home",
  Rooms: "modern bedroom interior",
  "Iconic Cities": "city apartment interior",
  Mountain: "mountain cabin exterior",
  "Amazing Pools": "villa swimming pool",
  Camping: "camping cabin",
  Farms: "farmhouse countryside",
  Boats: "houseboat accommodation"
};

const delay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Remove HTML tags from Wikimedia metadata
function cleanText(value = "") {
  return value
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#039;/g, "'")
    .replace(/&quot;/g, '"')
    .trim();
}

// Fetch images for one category
async function searchImages(category, searchQuery) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const params = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: searchQuery,
        gsrnamespace: "6",
        gsrlimit: "10",
        prop: "imageinfo",
        iiprop: "url|extmetadata",
        iiurlwidth: "800",
        format: "json"
      });

      const response = await fetch(`${API_URL}?${params}`, {
        headers: {
          "User-Agent": "StayEaseDemo/1.0 (property image research)"
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
      }

      const data = await response.json();

      if (data.error) {
        if (
          data.error.code === "cirrussearch-too-busy-error" &&
          attempt < 3
        ) {
          console.log(`Search busy for ${category}. Retrying...`);
          await delay(attempt * 5000);
          continue;
        }

        throw new Error(data.error.info);
      }

      const pages = Object.values(data.query?.pages || {});

      const images = pages
        .map((page) => {
          const info = page.imageinfo?.[0];

          if (!info) return null;

          const metadata = info.extmetadata || {};

          const author = cleanText(
            metadata.Artist?.value || "Unknown"
          );

          const license = cleanText(
            metadata.LicenseShortName?.value || "Unknown"
          );

          return {
            category,
            title: page.title,
            imageUrl: info.thumburl || info.url,
            sourceUrl: info.descriptionurl,
            author,
            license,
            licenseUrl: metadata.LicenseUrl?.value || "",
            attributionRequired:
              metadata.AttributionRequired?.value === "true"
          };
        })
        .filter(
  (image) =>
    image &&
    ALLOWED_LICENSES.includes(image.license) &&
    image.author !== "Unknown" &&
    image.imageUrl &&
    image.sourceUrl &&
    image.licenseUrl &&
    !/\.(pdf|djvu)(?:$|[?#])/i.test(image.title)
);
      return {
        category,
        searchQuery,
        totalResults: pages.length,
        images
      };

    } catch (error) {
      if (attempt === 3) {
        console.error(`${category} failed:`, error.message);

        return {
          category,
          searchQuery,
          totalResults: 0,
          images: [],
          error: error.message
        };
      }

      await delay(3000);
    }
  }
}

// Fetch images from all categories
async function fetchAllCategoryImages() {
  const results = [];
  const seenUrls = new Set();

  console.log("\n===== STAYEASE IMAGE COLLECTION =====");

  for (const [category, query] of Object.entries(CATEGORIES)) {
    console.log(`\nSearching: ${category}`);

    const result = await searchImages(category, query);

    // Remove duplicate image URLs across categories
    const uniqueImages = result.images.filter((image) => {
      if (seenUrls.has(image.imageUrl)) {
        return false;
      }

      seenUrls.add(image.imageUrl);
      return true;
    });

    results.push({
      ...result,
      images: uniqueImages
    });

    console.log("Search results:", result.totalResults);
    console.log("Usable unique images:", uniqueImages.length);

    uniqueImages.forEach((image, index) => {
      console.log(`\n${category} - Image ${index + 1}`);
      console.log("Title:", image.title);
      console.log("Author:", image.author);
      console.log("License:", image.license);
      console.log("License URL:", image.licenseUrl);
      console.log("Attribution required:", image.attributionRequired);
      console.log("Source:", image.sourceUrl);
    });

    // Respect Wikimedia API request frequency
    await delay(2000);
  }

  return results;
}

// Save collected metadata to JSON
async function main() {
  try {
    const results = await fetchAllCategoryImages();

    const outputDir = path.join(__dirname, "../data");
    const outputFile = path.join(
      outputDir,
      "wikimedia-images.json"
    );

    fs.mkdirSync(outputDir, { recursive: true });

    fs.writeFileSync(
      outputFile,
      JSON.stringify(results, null, 2),
      "utf-8"
    );

    const totalResults = results.reduce(
      (sum, result) => sum + result.totalResults,
      0
    );

    const totalImages = results.reduce(
      (sum, result) => sum + result.images.length,
      0
    );

    console.log("\n===== FINAL SUMMARY =====");

    results.forEach((result) => {
      console.log(
        `${result.category}: ${result.images.length} usable images`
      );
    });

    console.log("\nTotal search results:", totalResults);
    console.log("Total unique filtered images:", totalImages);

    console.log("\nImage metadata saved successfully!");
    console.log("File:", outputFile);

  } catch (error) {
    console.error("Collection failed:", error.message);
  }
}

main();
