# Baseball Player Stats

A full-stack application for viewing and managing baseball player statistics with AI-generated player descriptions and player photos from Wikimedia Commons.

## Features

- **Modern Landing Page**: Animated hero section with feature highlights
- **Player List**: View career statistics with thumbnail images
- **Sorting**: Sort by any column (name, position, hits, HR, AVG, RBI, OPS)
- **Pagination**: Server-side pagination for efficient data loading
- **AI Descriptions**: Click on any player to see an AI-generated description (powered by Gemini)
- **Player Images**: Photos from Wikimedia Commons with proper attribution (CC-licensed)
- **Edit Players**: Modify player statistics locally
- **Caching**: Daily caching of AI descriptions with fallback to stale cache

## Tech Stack

- **Frontend**: React + Vite + React Router + Pico CSS
- **Backend**: Node.js + Fastify
- **Database**: PostgreSQL
- **AI**: Google Gemini API
- **Images**: Wikimedia Commons API
- **Infrastructure**: Docker Compose

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Node.js 20+ (for local development)
- pnpm
- Gemini API Key (get one at https://makersuite.google.com/app/apikey)

### Quick Start with Docker

1. Clone the repository and create environment file:

```bash
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY
```

2. Start all services:

```bash
docker compose up --build
```

3. Access the application:
   - Frontend: http://localhost:5173
   - API: http://localhost:3000

### Local Development

1. Start PostgreSQL:

```bash
docker compose up db
```

2. Start the server:

```bash
cd server
cp .env.example .env
# Edit .env with your settings
pnpm install
pnpm dev
```

3. Start the client:

```bash
cd client
pnpm install
pnpm dev
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/players` | List players with images (paginated) |
| GET | `/api/players/:id` | Get single player with image |
| GET | `/api/players/:id/description` | Get AI description |
| GET | `/api/players/:id/image` | Get or fetch player image |
| PUT | `/api/players/:id` | Update player stats |
| GET | `/api/health` | Health check |

### Query Parameters for GET /api/players

- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)
- `sort` - Sort field: `hits`, `home_runs`, `player_name`, `avg`, `games`, `rbi`, `ops`, `position`
- `order` - Sort order: `asc` or `desc`

## Testing

```bash
cd server
pnpm test
```

## Architecture Notes

### Data Seeding

The database is seeded once on first startup from the external API (https://api.hirefraction.com/api/test/baseball). This is a one-time operation since the external API is read-only.

### Player Images

- Images are fetched asynchronously from Wikimedia Commons after server startup
- Uses the MediaWiki API to search for player photos
- Stores thumbnail URLs (100px) and full-size URLs
- Includes attribution, license info, and source links
- Falls back to styled initials avatar when no image is available

### Player Edits

Edits made through the UI are saved locally to PostgreSQL. The external API does not support updates, so changes persist only in our database.

### AI Description Caching

- Descriptions are cached per player per calendar day (UTC)
- On cache miss or stale cache: attempt to generate new description
- On Gemini failure: fallback to stale cached description if available
- No cron job needed - freshness is checked on-demand

### Data Quirks

The external API has some mislabeled fields:
- `"third baseman"` actually contains triples (3B)
- `"Caught stealing"` can be `"--"` for missing data

## License

Player images are sourced from Wikimedia Commons under various Creative Commons licenses. Attribution is displayed in the player detail modal.
