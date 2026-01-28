import { z } from "zod";

const configSchema = z.object({
  bskyHandle: z.string().min(1, "BSKY_HANDLE is required"),
  bskyPassword: z.string().min(1, "BSKY_PASSWORD is required"),
  bskyService: z.string().url().default("https://bsky.social"),
  anthropicApiKey: z.string().optional(),
});

export type Config = z.infer<typeof configSchema>;

export function getConfig(): Config {
  const config = {
    bskyHandle: process.env.BSKY_HANDLE,
    bskyPassword: process.env.BSKY_PASSWORD,
    bskyService: process.env.BSKY_SERVICE || "https://bsky.social",
    anthropicApiKey: process.env.ANTHROPIC_API_KEY,
  };

  try {
    return configSchema.parse(config);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error("Configuration error:");
      error.errors.forEach((err) => {
        console.error(`  ${err.path.join(".")}: ${err.message}`);
      });
      process.exit(1);
    }
    throw error;
  }
}
