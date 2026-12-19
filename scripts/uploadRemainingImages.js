
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { cloudinary } = require("../cloudConfig");

const sourcePath = path.join(__dirname, "../data/wikimedia-images.json");
const pilotPath = path.join(__dirname, "../data/cloudinary-pilot-results.json");
const outputPath = path.join(__dirname, "../data/cloudinary-remaining-results.json");

async function main() {
  if (!fs.existsSync(sourcePath) || !fs.existsSync(pilotPath)) {
    throw new Error("Source dataset or pilot results are missing.");
  }

  if (fs.existsSync(outputPath)) {
    throw new Error("Remaining results file already exists. Check it before retrying.");
  }

  const categories = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
  const pilot = JSON.parse(fs.readFileSync(pilotPath, "utf8"));

  const allImages = categories.flatMap((category) =>
    category.images.map((image) => ({
      ...image,
      category: category.category,
    }))
  );

  const pilotUrls = new Set(
    pilot.map((uploaded) => {
      const match = allImages.find((image) => image.title === uploaded.title);
      return match?.imageUrl;
    }).filter(Boolean)
  );

  const remaining = allImages.filter(
    (image) => !pilotUrls.has(image.imageUrl)
  );

  const results = [];

  for (let i = 0; i < remaining.length; i++) {
    const image = remaining[i];

    try {
      console.log(`Uploading ${i + 1}/${remaining.length}: ${image.title}`);

      const uploaded = await cloudinary.uploader.upload(image.imageUrl, {
        folder: `StayEase/synthetic-listings/${image.category
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")}`,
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

      // Save progress after every successful upload.
      fs.writeFileSync(outputPath, JSON.stringify(results, null, 2));

      console.log("Uploaded successfully.");
    } catch (error) {
      console.error(`Upload failed: ${image.title}`);
      console.error(error.message);
    }
  }

  console.log("\nRemaining upload completed.");
  console.log(`Successful uploads: ${results.length}/${remaining.length}`);
  console.log(`Failed uploads: ${remaining.length - results.length}`);
}

main().catch((error) => {
  console.error("Script failed:", error.message);
  process.exitCode = 1;
});
