# Museo Bot

A Bluesky bot that posts random artworks from the Metropolitan Museum of Art's collection.

## Features

- Posts random artworks from the Met's 400,000+ item collection
- Only selects items with high-quality images
- Posts multiple images when available for an artwork
- Includes artwork metadata (title, artist, date, medium, culture)
- Links back to the Met's website for each piece
- Optional AI-generated alt text using Claude API
- Runs automatically via GitHub Actions

## Setup

### Prerequisites

- Node.js 18 or later
- A Bluesky account for the bot
- (Optional) Anthropic API key for AI-generated alt text

### Installation

1. Clone this repository:
```bash
git clone <your-repo-url>
cd museo
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

4. Configure your environment variables in `.env`:
   - `BSKY_HANDLE`: Your Bluesky handle (e.g., `museo.bsky.social`)
   - `BSKY_PASSWORD`: Your Bluesky app password (create one at Settings > App Passwords)
   - `ANTHROPIC_API_KEY` (optional): Your Anthropic API key for AI-generated alt text

### Running Locally

Build the project:
```bash
npm run build
```

Test with dry-run mode (won't actually post):
```bash
npm run dev -- --dry-run
```

Post for real:
```bash
npm start
```

### Deploying to GitHub Actions

1. Go to your repository's Settings > Secrets and variables > Actions

2. Add the following secrets:
   - `BSKY_HANDLE`: Your Bluesky handle
   - `BSKY_PASSWORD`: Your Bluesky app password
   - `ANTHROPIC_API_KEY` (optional): Your Anthropic API key

3. Enable GitHub Actions in your repository

4. The bot will run automatically every 90 minutes (configurable in `.github/workflows/post.yml`)

5. You can also trigger it manually from the Actions tab

## How It Works

1. **Random Selection**: The bot queries the Met's Collection API for objects with images, then randomly selects one
2. **Image Download**: Downloads the high-resolution image from the Met's servers, plus any additional images if available
3. **Alt Text Generation**:
   - If Claude API is configured: Generates descriptive alt text analyzing the artwork
   - Otherwise: Uses metadata (title, artist, medium) as alt text
4. **Post Formatting**: Creates a post with the artwork's metadata and a link to the Met's page
5. **Publishing**: Uploads all images and posts to Bluesky

## Configuration

### Posting Frequency

Edit `.github/workflows/post.yml` to change the schedule:
```yaml
schedule:
  - cron: '*/90 * * * *'  # Every 90 minutes
```

Common patterns:
- Every hour: `'0 * * * *'`
- Every 2 hours: `'0 */2 * * *'`
- Daily at 9am UTC: `'0 9 * * *'`

### Alt Text

The bot supports two modes for alt text:

1. **AI-Generated (recommended)**: Set `ANTHROPIC_API_KEY` to use Claude to generate descriptive alt text
2. **Metadata-based (fallback)**: If no API key is provided, uses the artwork's title, artist, and medium

AI-generated alt text provides better descriptions for visually impaired users.

## API Rate Limits

- **Met Museum API**: 80 requests per second (we make 2-3 per run)
- **Anthropic API**: Depends on your plan (we make 1 request per run if enabled)
- **Bluesky**: No documented rate limit for posting (but be reasonable)

## Project Structure

```
museo/
├── src/
│   ├── index.ts                    # Main entry point
│   └── lib/
│       ├── config.ts               # Configuration and environment variables
│       ├── met-api.ts              # Met Museum API client
│       ├── alt-text-generator.ts   # Alt text generation (Claude + fallback)
│       ├── post-formatter.ts       # Post text formatting
│       └── bluesky-bot.ts          # Bluesky posting logic
├── .github/
│   └── workflows/
│       └── post.yml                # GitHub Actions workflow
├── package.json
├── tsconfig.json
└── README.md
```

## Credits

- Built with [@atproto/api](https://github.com/bluesky-social/atproto)
- Powered by the [Metropolitan Museum of Art Collection API](https://metmuseum.github.io/)
- Optional AI alt text by [Anthropic Claude](https://www.anthropic.com/)
- Inspired by [Phil Nash's bsky-bot template](https://github.com/philnash/bsky-bot)

## License

MIT
