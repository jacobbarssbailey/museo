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

  // Download the image
  console.log("Downloading image...");
  let imageBuffer = await metAPI.downloadImage(metObject.primaryImage);

  // Optimize image for Bluesky
  console.log("Optimizing image...");
  imageBuffer = await imageOptimizer.optimize(imageBuffer);

  // Generate alt text
  const altText = await altTextGenerator.generate(imageBuffer, metObject);

  // Format post text
  let postText = postFormatter.format(metObject);

  // Validate and truncate if necessary
  if (!postFormatter.validate(postText)) {
    console.warn("Post text exceeds character limit, truncating...");
    postText = postFormatter.truncate(postText);
  }

  return {
    text: postText,
    image: imageBuffer,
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
