import sharp from "sharp";

const MAX_SIZE_BYTES = 976 * 1024; // ~976KB (Bluesky's limit)
const MAX_DIMENSION = 2000; // Max width or height in pixels

export class ImageOptimizer {
  /**
   * Optimize an image to fit within Bluesky's size limits
   * @param imageBuffer Original image buffer
   * @returns Optimized image buffer
   */
  async optimize(imageBuffer: Buffer): Promise<Buffer> {
    console.log(`Original image size: ${(imageBuffer.length / 1024 / 1024).toFixed(2)}MB`);

    // Get image metadata
    const image = sharp(imageBuffer);
    const metadata = await image.metadata();

    console.log(`Original dimensions: ${metadata.width}x${metadata.height}`);

    // Start with reasonable quality
    let quality = 85;
    let optimized = imageBuffer;

    // Resize if the image is too large dimensionally
    if (metadata.width && metadata.height) {
      const maxDim = Math.max(metadata.width, metadata.height);

      if (maxDim > MAX_DIMENSION) {
        const scale = MAX_DIMENSION / maxDim;
        const newWidth = Math.round(metadata.width * scale);
        const newHeight = Math.round(metadata.height * scale);

        console.log(`Resizing to ${newWidth}x${newHeight}`);

        optimized = await sharp(imageBuffer)
          .resize(newWidth, newHeight, {
            fit: "inside",
            withoutEnlargement: true,
          })
          .jpeg({ quality })
          .toBuffer();
      }
    }

    // If still too large, progressively reduce quality
    while (optimized.length > MAX_SIZE_BYTES && quality > 20) {
      quality -= 5;
      console.log(`Compressing with quality ${quality}...`);

      optimized = await sharp(imageBuffer)
        .resize(MAX_DIMENSION, MAX_DIMENSION, {
          fit: "inside",
          withoutEnlargement: true,
        })
        .jpeg({ quality })
        .toBuffer();
    }

    // If still too large after aggressive compression, resize more
    if (optimized.length > MAX_SIZE_BYTES) {
      console.log("Still too large, reducing dimensions further...");

      let targetDimension = MAX_DIMENSION;
      while (optimized.length > MAX_SIZE_BYTES && targetDimension > 500) {
        targetDimension -= 100;
        console.log(`Trying ${targetDimension}px max dimension...`);

        optimized = await sharp(imageBuffer)
          .resize(targetDimension, targetDimension, {
            fit: "inside",
            withoutEnlargement: true,
          })
          .jpeg({ quality: 80 })
          .toBuffer();
      }
    }

    console.log(
      `Optimized image size: ${(optimized.length / 1024).toFixed(2)}KB (${((optimized.length / imageBuffer.length) * 100).toFixed(1)}% of original)`
    );

    if (optimized.length > MAX_SIZE_BYTES) {
      throw new Error(
        `Failed to optimize image below ${(MAX_SIZE_BYTES / 1024).toFixed(0)}KB limit`
      );
    }

    return optimized;
  }
}
