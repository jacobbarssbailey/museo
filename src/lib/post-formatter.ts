import type { MetObject } from "./met-api.js";

export class PostFormatter {
  /**
   * Format post text for a Met object
   * @param metObject Met object metadata
   * @returns Formatted post text
   */
  format(metObject: MetObject): string {
    const lines: string[] = [];

    // Title (no quotes)
    if (metObject.title) {
      lines.push(metObject.title);
    }

    // Culture
    if (metObject.culture) {
      lines.push(metObject.culture);
    }

    // Artist
    if (metObject.artistDisplayName) {
      lines.push(metObject.artistDisplayName);
    }

    // Date
    if (metObject.objectDate) {
      lines.push(metObject.objectDate);
    }

    // Add blank line before link
    lines.push("");

    // Link to Met page (just the URL)
    if (metObject.objectURL) {
      lines.push(metObject.objectURL);
    }

    return lines.join("\n");
  }

  /**
   * Validate that post text fits within Bluesky's character limit
   * @param text Post text
   * @returns True if valid, false otherwise
   */
  validate(text: string): boolean {
    const BLUESKY_MAX_LENGTH = 300; // Bluesky's character limit
    return text.length <= BLUESKY_MAX_LENGTH;
  }

  /**
   * Truncate post text if it exceeds character limit
   * @param text Post text
   * @returns Truncated text
   */
  truncate(text: string): string {
    const BLUESKY_MAX_LENGTH = 300;

    if (text.length <= BLUESKY_MAX_LENGTH) {
      return text;
    }

    // Try to truncate at a line break
    const lines = text.split("\n");
    let result = "";

    for (const line of lines) {
      if ((result + line + "\n").length > BLUESKY_MAX_LENGTH - 3) {
        break;
      }
      result += line + "\n";
    }

    // Add ellipsis
    result = result.trim() + "...";

    return result;
  }
}
