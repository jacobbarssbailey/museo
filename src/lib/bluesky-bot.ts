import { BskyAgent, RichText, AppBskyFeedPost } from "@atproto/api";
import type { Config } from "./config.js";

export interface PostWithImage {
  text: string;
  images: Buffer[];
  altText: string;
}

export class BlueskyBot {
  private agent: BskyAgent;
  private config: Config;

  constructor(config: Config) {
    this.config = config;
    this.agent = new BskyAgent({
      service: config.bskyService,
    });
  }

  /**
   * Authenticate with Bluesky
   */
  async login(): Promise<void> {
    await this.agent.login({
      identifier: this.config.bskyHandle,
      password: this.config.bskyPassword,
    });
    console.log(`Logged in as ${this.config.bskyHandle}`);
  }

  /**
   * Upload an image and get a blob reference
   * @param image Image buffer
   * @param altText Alt text for the image
   * @returns Blob reference
   */
  private async uploadImage(image: Buffer, altText: string) {
    const response = await this.agent.uploadBlob(image, {
      encoding: "image/jpeg",
    });

    return {
      alt: altText,
      image: response.data.blob,
      aspectRatio: undefined, // Let Bluesky determine aspect ratio
    };
  }

  /**
   * Post text with images to Bluesky
   * @param post Post content with images
   */
  async postWithImage(post: PostWithImage): Promise<void> {
    console.log(`Uploading ${post.images.length} image(s)...`);
    const imageEmbeds = await Promise.all(
      post.images.map((img) => this.uploadImage(img, post.altText))
    );

    console.log("Creating post with text and images...");
    const rt = new RichText({ text: post.text });
    await rt.detectFacets(this.agent);

    const postRecord: AppBskyFeedPost.Record = {
      $type: "app.bsky.feed.post",
      text: rt.text,
      facets: rt.facets,
      embed: {
        $type: "app.bsky.embed.images",
        images: imageEmbeds,
      },
      createdAt: new Date().toISOString(),
    };

    const response = await this.agent.post(postRecord);
    console.log("Post created successfully!");
    console.log(`View at: https://bsky.app/profile/${this.config.bskyHandle}/post/${response.uri.split("/").pop()}`);
  }

  /**
   * Run the bot with a given post generator
   * @param postGenerator Function that generates post content
   * @param dryRun If true, don't actually post
   */
  static async run(
    postGenerator: () => Promise<PostWithImage>,
    config: Config,
    dryRun: boolean = false
  ): Promise<void> {
    const bot = new BlueskyBot(config);

    try {
      await bot.login();
      const post = await postGenerator();

      if (dryRun) {
        console.log("\n=== DRY RUN MODE ===");
        console.log("Post text:");
        console.log(post.text);
        console.log("\nAlt text:");
        console.log(post.altText);
        console.log(`\nImages: ${post.images.length}`);
        post.images.forEach((img, i) => {
          console.log(`  Image ${i + 1} size: ${img.length} bytes`);
        });
        console.log("===================\n");
      } else {
        await bot.postWithImage(post);
      }
    } catch (error) {
      console.error("Bot error:", error);
      throw error;
    }
  }
}
