
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { cloudinary } = require("../cloudConfig");

const sourcePath = path.join(__dirname, "../data/wikimedia-images.json");
const pilotPath = path.join(__dirname, "../data/cloudinary-pilot-results.json");
const remainingPath = path.join(__dirname, "../data/cloudinary-remaining-results.json");
const outputPath = path.join(__dirname, "../data/cloudinary-retry-results.json");

async function main() {
  const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
  const pilot = JSON.parse(fs.readFileSync(pilotPath, "utf8"));
  const remaining = JSON.parse(fs.readFileSync(remainingPath, "utf8"));

  if (fs.existsSync(outputPath)) {
    throw new Error("Retry result file already exists.");
  }

  const allImages = source.flatMap((category) =>
    category.images.map((image) => ({
      ...image,
      category: category.category,
    }))
  );

  const uploadedTitles = new Set(
    [...pilot, ...remaining].map((item) => item.title)
  );

  const failed = allImages.filter(
    (image) => !uploadedTitles.has(image.title)
  );

  const results = [];

  for (const image of failed) {
    try {
      console.log(`Retrying: ${image.title}`);

      const uploaded = await cloudinary.uploader.upload(image.imageUrl, {
        folder: `StayEase/synthetic-listings/${image.category.toLowerCase()}`,
        resource_type: "image",
        unique_filename: true,
        overwrite: false,
      });

      results.push({
        category: image.category,
        title: image.title,
        image: {
          url: uploaded.secure_url,
          filename: uploaded.public_id,
          attribution: {
            author: image.author,
            license: image.license,
            licenseUrl: image.licenseUrl,
            sourceUrl: image.sourceUrl,
          },
        },
      });

      fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));
      console.log("Retry successful.");
    } catch (error) {
      console.error("Retry failed:", error.message);
    }
  }

  console.log(`\nRetry successful: ${results.length}/${failed.length}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
