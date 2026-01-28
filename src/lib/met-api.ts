/**
 * Client for the Metropolitan Museum of Art Collection API
 * Documentation: https://metmuseum.github.io/
 */

export interface MetObject {
  objectID: number;
  isHighlight: boolean;
  accessionNumber: string;
  accessionYear: string;
  isPublicDomain: boolean;
  primaryImage: string;
  primaryImageSmall: string;
  additionalImages: string[];
  constituents: Array<{
    constituentID: number;
    role: string;
    name: string;
    constituentULAN_URL: string;
    constituentWikidata_URL: string;
    gender: string;
  }> | null;
  department: string;
  objectName: string;
  title: string;
  culture: string;
  period: string;
  dynasty: string;
  reign: string;
  portfolio: string;
  artistRole: string;
  artistPrefix: string;
  artistDisplayName: string;
  artistDisplayBio: string;
  artistSuffix: string;
  artistAlphaSort: string;
  artistNationality: string;
  artistBeginDate: string;
  artistEndDate: string;
  artistGender: string;
  artistWikidata_URL: string;
  artistULAN_URL: string;
  objectDate: string;
  objectBeginDate: number;
  objectEndDate: number;
  medium: string;
  dimensions: string;
  measurements: Array<{
    elementName: string;
    elementDescription: string | null;
    elementMeasurements: {
      Height: number;
      Width: number;
    };
  }> | null;
  creditLine: string;
  geographyType: string;
  city: string;
  state: string;
  county: string;
  country: string;
  region: string;
  subregion: string;
  locale: string;
  locus: string;
  excavation: string;
  river: string;
  classification: string;
  rightsAndReproduction: string;
  linkResource: string;
  metadataDate: string;
  repository: string;
  objectURL: string;
  tags: Array<{
    term: string;
    AAT_URL: string;
    Wikidata_URL: string;
  }> | null;
  objectWikidata_URL: string;
  isTimelineWork: boolean;
  GalleryNumber: string;
}

export interface SearchResponse {
  total: number;
  objectIDs: number[] | null;
}

const MET_API_BASE = "https://collectionapi.metmuseum.org/public/collection/v1";

export class MetAPI {
  private async fetch<T>(path: string): Promise<T> {
    const url = `${MET_API_BASE}${path}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Met API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }

  /**
   * Search for objects with images
   * @param query Search query (defaults to "*" for all objects)
   * @returns Array of object IDs
   */
  async searchObjectsWithImages(query: string = "*"): Promise<number[]> {
    const params = new URLSearchParams({
      hasImages: "true",
      q: query,
    });

    const result = await this.fetch<SearchResponse>(`/search?${params}`);
    console.log(`Search returned ${result.total} total results`);
    return result.objectIDs || [];
  }

  /**
   * Get details for a specific object
   * @param objectId The Met object ID
   * @returns Object details
   */
  async getObject(objectId: number): Promise<MetObject> {
    return this.fetch<MetObject>(`/objects/${objectId}`);
  }

  /**
   * Get a random object with an image
   * @param maxAttempts Maximum number of attempts to find a valid object
   * @returns A random object with a primary image
   */
  async getRandomObjectWithImage(maxAttempts: number = 10): Promise<MetObject> {
    // Try multiple search strategies to get a large pool of objects
    console.log("Searching for objects with images...");
    let objectIds: number[] = [];

    // Strategy 1: Try wildcard search
    objectIds = await this.searchObjectsWithImages("*");

    // Strategy 2: If wildcard fails, try broad search terms
    if (objectIds.length === 0) {
      console.log("Wildcard search failed, trying broad search terms...");
      const searchTerms = ["art", "painting", "sculpture", "pottery", "drawing"];

      for (const term of searchTerms) {
        objectIds = await this.searchObjectsWithImages(term);
        if (objectIds.length > 0) {
          console.log(`Found results with search term: "${term}"`);
          break;
        }
      }
    }

    if (objectIds.length === 0) {
      throw new Error("No objects with images found");
    }

    console.log(`Found ${objectIds.length} objects with images`);

    // Try to find a valid object with a primary image
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const randomIndex = Math.floor(Math.random() * objectIds.length);
      const objectId = objectIds[randomIndex];

      console.log(`Attempt ${attempt + 1}: Fetching object ${objectId}...`);

      try {
        const object = await this.getObject(objectId);

        // Verify it has a primary image
        if (object.primaryImage) {
          console.log(`Found valid object: "${object.title}"`);
          return object;
        }

        console.log(`Object ${objectId} has no primary image, trying another...`);
      } catch (error) {
        console.error(`Failed to fetch object ${objectId}:`, error);
      }
    }

    throw new Error(`Failed to find a valid object after ${maxAttempts} attempts`);
  }

  /**
   * Download an image from a URL
   * @param imageUrl URL of the image
   * @returns Image as a Buffer
   */
  async downloadImage(imageUrl: string): Promise<Buffer> {
    const response = await fetch(imageUrl);

    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.status} ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }
}
