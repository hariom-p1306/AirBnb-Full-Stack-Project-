
require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { cloudinary } = require("../cloudConfig");

const inputPath = path.join(__dirname, "../data/wikimedia-images.json");
const outputPath = path.join(__dirname, "../data/cloudinary-pilot-results.json");

async function main() {
  if (!fs.existsSync(inputPath)) {
    throw new Error("Wikimedia image dataset not found.");
  }

  // Prevent accidental duplicate uploads when rerunning the script.
  if (fs.existsSync(outputPath)) {
    throw new Error(
      "Pilot result file already exists. Check it before running again."
    );
  }

  const categories = JSON.parse(fs.readFileSync(inputPath, "utf8"));

  const images = categories
    .flatMap((category) =>
      category.images.map((image) => ({
        ...image,
        category: category.category,
      }))
    )
    .slice(0, 10);

  if (images.length !== 10) {
    throw new Error(`Expected 10 images, found ${images.length}.`);
  }

  const results = [];

  for (let i = 0; i < images.length; i++) {
    const image = images[i];

    try {
      console.log(`Uploading ${i + 1}/10: ${image.title}`);

      const uploaded = await cloudinary.uploader.upload(image.imageUrl, {
        folder: "StayEase/synthetic-listings/pilot",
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
      console.error(`Upload failed for: ${image.title}`);
      console.error(error.message);
    }
  }

  console.log("\nPilot upload completed.");
  console.log(`Successful uploads: ${results.length}/10`);
  console.log(`Results saved to: ${outputPath}`);
}

main().catch((error) => {
  console.error("Pilot script failed:", error.message);
  process.exitCode = 1;
});
