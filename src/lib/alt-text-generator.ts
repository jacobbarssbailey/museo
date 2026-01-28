import Anthropic from "@anthropic-ai/sdk";
import type { MetObject } from "./met-api.js";

export class AltTextGenerator {
  private anthropic: Anthropic | null = null;

  constructor(apiKey?: string) {
    if (apiKey) {
      this.anthropic = new Anthropic({ apiKey });
    }
  }

  /**
   * Generate alt text using Claude API
   * @param imageBuffer Image data
   * @param metObject Met object metadata for context
   * @returns Descriptive alt text
   */
  private async generateWithClaude(imageBuffer: Buffer, metObject: MetObject): Promise<string> {
    if (!this.anthropic) {
      throw new Error("Claude API not configured");
    }

    const base64Image = imageBuffer.toString("base64");

    const message = await this.anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 300,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/jpeg",
                data: base64Image,
              },
            },
            {
              type: "text",
              text: `You are generating alt text for a museum artwork being posted on social media. The artwork is from the Metropolitan Museum of Art.

Here's the metadata:
Title: ${metObject.title}
Artist: ${metObject.artistDisplayName || "Unknown"}
Date: ${metObject.objectDate || "Date unknown"}
Medium: ${metObject.medium || "Medium unknown"}
Culture: ${metObject.culture || "N/A"}

Generate concise, descriptive alt text (2-3 sentences max) that:
1. Describes what you see in the image
2. Mentions key visual elements, colors, composition
3. Is useful for visually impaired users

Do not include the title, artist, or date in the alt text as that's already in the post text. Focus only on describing the visual content.`,
            },
          ],
        },
      ],
    });

    const textContent = message.content.find((block) => block.type === "text");
    if (!textContent || textContent.type !== "text") {
      throw new Error("No text content in Claude response");
    }

    return textContent.text.trim();
  }

  /**
   * Generate alt text from Met metadata (fallback)
   * @param metObject Met object metadata
   * @returns Alt text based on metadata
   */
  private generateFromMetadata(metObject: MetObject): string {
    const parts: string[] = [];

    if (metObject.title) {
      parts.push(metObject.title);
    }

    if (metObject.artistDisplayName) {
      parts.push(`by ${metObject.artistDisplayName}`);
    }

    if (metObject.objectDate) {
      parts.push(metObject.objectDate);
    }

    if (metObject.medium) {
      parts.push(metObject.medium);
    }

    return parts.join(", ");
  }

  /**
   * Generate alt text for a Met object image
   * @param imageBuffer Image data
   * @param metObject Met object metadata
   * @returns Alt text (uses Claude if available, otherwise metadata)
   */
  async generate(imageBuffer: Buffer, metObject: MetObject): Promise<string> {
    if (this.anthropic) {
      console.log("Generating alt text with Claude...");
      try {
        return await this.generateWithClaude(imageBuffer, metObject);
      } catch (error) {
        console.error("Failed to generate alt text with Claude:", error);
        console.log("Falling back to metadata-based alt text");
      }
    }

    console.log("Using metadata-based alt text");
    return this.generateFromMetadata(metObject);
  }
}
