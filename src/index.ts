import { getConfig } from "./lib/config.js";
import { MetAPI } from "./lib/met-api.js";
import { AltTextGenerator } from "./lib/alt-text-generator.js";
import { PostFormatter } from "./lib/post-formatter.js";
import { ImageOptimizer } from "./lib/image-optimizer.js";
import { BlueskyBot, PostWithImage } from "./lib/bluesky-bot.js";

async function generatePost(): Promise<PostWithImage> {
  const config = getConfig();
  const metAPI = new MetAPI();
  const altTextGenerator = new AltTextGenerator(config.anthropicApiKey);
  const postFormatter = new PostFormatter();
  const imageOptimizer = new ImageOptimizer();

  // Get a random object from the Met
  console.log("Fetching random Met object...");
  const metObject = await metAPI.getRandomObjectWithImage();

  // Collect up to 4 image URLs (primary + additional)
  const imageUrls: string[] = [metObject.primaryImage];
  if (metObject.additionalImages && metObject.additionalImages.length > 0) {
    // Add up to 3 additional images (for a total of 4)
    const additionalCount = Math.min(3, metObject.additionalImages.length);
    imageUrls.push(...metObject.additionalImages.slice(0, additionalCount));
    console.log(`Found ${metObject.additionalImages.length} additional images, using ${additionalCount}`);
  }

  console.log(`Downloading ${imageUrls.length} image(s)...`);

  // Download and optimize all images
  const imageBuffers: Buffer[] = [];
  for (let i = 0; i < imageUrls.length; i++) {
    console.log(`Downloading image ${i + 1}/${imageUrls.length}...`);
    const rawBuffer = await metAPI.downloadImage(imageUrls[i]);

    console.log(`Optimizing image ${i + 1}/${imageUrls.length}...`);
    const optimizedBuffer = await imageOptimizer.optimize(rawBuffer);
    imageBuffers.push(optimizedBuffer);
  }

  // Generate alt text (use first image for Claude analysis)
  const altText = await altTextGenerator.generate(imageBuffers[0], metObject);

  // Format post text
  let postText = postFormatter.format(metObject);

  // Validate and truncate if necessary
  if (!postFormatter.validate(postText)) {
    console.warn("Post text exceeds character limit, truncating...");
    postText = postFormatter.truncate(postText);
  }

  return {
    text: postText,
    images: imageBuffers,
    altText,
  };
}

async function main() {
  const config = getConfig();

  // Check if dry run mode is enabled
  const dryRun = process.argv.includes("--dry-run");

  if (dryRun) {
    console.log("Running in dry-run mode (no post will be created)");
  }

  try {
    await BlueskyBot.run(generatePost, config, dryRun);
  } catch (error) {
    console.error("Failed to run bot:", error);
    process.exit(1);
  }
}

main();
