# Baseball player stats site development
_Exported on 1/27/2026 at 19:10:04 EST from Cursor (2.4.21)_

---

**User**

I want to build a baseball player stats site.

I will use a public api for stats: https://api.hirefraction.com/api/test/baseball 
I will also use a gemini api key to generate general descriptions of players. We will cache these descriptions the first time they are generated per day

UI requirements:
- list players along with stats from the api
- allow sorting by hits or home-runs
- when a user clicks a player in the list, generate and show the description (from gemini or cache)
- include an edit button to allow the user to edit a player's data

Technical requirements:
Use react on the frontend with a minimal but modern style framework. Prefer css styles of class-heavy frameworks. Propose a few options for me to consider before starting.

Use nodejs on the server-side with fastify. Let's use pnpm to manage dependencies.
Use docker compose to orchestrate the api and database.
Create a postgresql db container.

In addition to the UI, research how to use the public api and what data it returns. Propose a method to lazy-load or paginate the UI depending on the API.

We should also consider a background job to hydrate the db from api (again depending on the api). Lastly, consider some basic test coverage for key components, endpoints, or integrations.

After we review the api and decide on a UI style, you will start the implementation. Provide relevant code snippets for major architectural decisions.

---

**Cursor**

I'll analyze the API and research styling options for your baseball player stats site. Let me start by exploring the API data and then propose options for the UI framework.

## API Analysis

Based on the search results, the API at `https://api.hirefraction.com/api/test/baseball` returns a JSON array of player statistics with the following structure:

**Fields per player:**
- `Player name` - Player identifier (e.g., "B Bonds", "H Aaron")
- `position` - Playing position (e.g., "LF", "RF", "CF", "1B", "SS", "C", "DH", "3B", "2B")
- `Games` - Total games played
- `At-bat` - Total at-bats
- `Runs` - Total runs scored
- `Hits` - Total hits
- `Double (2B)` - Doubles
- `third baseman` - Triples (mislabeled in API)
- `home run` - Home runs
- `run batted in` - RBIs
- `a walk` - Walks (BB)
- `Strikeouts` - Strikeouts
- `stolen base` - Stolen bases
- `Caught stealing` - Caught stealing (can be "--" for missing data)
- `AVG` - Batting average
- `On-base Percentage` - OBP
- `Slugging Percentage` - SLG
- `On-base Plus Slugging` - OPS

**Key observations:**
1. **Data volume**: ~160 players in the response - small enough to load entirely, but pagination would improve UX
2. **No pagination support**: The API returns all data at once (no `page`, `limit`, or `offset` parameters visible)
3. **Static data**: Appears to be historical career stats, not live data
4. **Data quirks**: Some fields are mislabeled ("third baseman" = triples), some values are strings ("--")

## Proposed Architecture

### Data Loading Strategy
Since the API returns all ~160 players at once with no pagination:
1. **Background job**: Fetch and hydrate PostgreSQL on startup and periodically (daily cron)
2. **Server-side pagination**: Our Fastify API provides paginated endpoints from the database
3. **Frontend**: Implements client-side pagination/virtual scrolling from our API

### UI Style Framework Options

Here are three options ranging from minimal to slightly more opinionated:

| Option | Framework | Pros | Cons |
|--------|-----------|------|------|
| **A** | **Vanilla CSS + CSS Modules** | Full control, no bloat, truly minimal | More manual work for consistency |
| **B** | **Open Props + CSS** | Modern CSS custom properties, utility-like but semantic | Requires learning the props system |
| **C** | **Pico CSS** | Classless/minimal classes, semantic HTML styling, dark mode built-in | Less customizable, opinionated defaults |

My recommendation is **Option B (Open Props)** or **Option C (Pico CSS)** because:
- Both avoid heavy class pollution (unlike Tailwind)
- Pico is truly minimal (~10KB) and works great for data-heavy UIs
- Open Props gives more flexibility while still being modern

### Proposed Tech Stack Summary

```
┌─────────────────────────────────────────────────────────┐
│                    Docker Compose                        │
├─────────────────┬─────────────────┬─────────────────────┤
│   React App     │  Fastify API    │   PostgreSQL        │
│   (Vite)        │  (Node.js)      │                     │
│   + Pico/Open   │  + node-cron    │   - players table   │
│     Props       │  + pg           │   - descriptions    │
│                 │  + Gemini SDK   │     (cached)        │
└─────────────────┴─────────────────┴─────────────────────┘
```

### Database Schema (Draft)

```sql
-- Players table (hydrated from API)
CREATE TABLE players (
  id SERIAL PRIMARY KEY,
  player_name VARCHAR(100) NOT NULL,
  position VARCHAR(10),
  games INT,
  at_bat INT,
  runs INT,
  hits INT,
  doubles INT,
  triples INT,
  home_runs INT,
  rbi INT,
  walks INT,
  strikeouts INT,
  stolen_bases INT,
  caught_stealing INT,
  avg DECIMAL(4,3),
  obp DECIMAL(4,3),
  slg DECIMAL(4,3),
  ops DECIMAL(4,3),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Cached Gemini descriptions
CREATE TABLE player_descriptions (
  id SERIAL PRIMARY KEY,
  player_name VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  generated_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(player_name, generated_date)
);
```

### API Endpoints (Draft)

```
GET  /api/players?page=1&limit=20&sort=hits|home_runs&order=asc|desc
GET  /api/players/:id
GET  /api/players/:id/description  (generates or returns cached)
PUT  /api/players/:id              (edit player data)
POST /api/sync                     (trigger manual sync from external API)
```

---

**Questions for you before implementation:**

1. **UI Framework**: Which option do you prefer - A (Vanilla CSS), B (Open Props), or C (Pico CSS)?

2. **Gemini caching strategy**: Should the daily cache be:
   - Per calendar day (UTC midnight reset), or
   - 24-hour TTL from generation time?

3. **Edit functionality**: When a user edits player data, should changes:
   - Only persist locally (overwritten on next API sync), or
   - Be preserved with a flag to prevent sync overwriting?

4. **Test coverage priority**: Which areas should have test coverage first?
   - API endpoint integration tests
   - React component unit tests
   - Database sync job tests

---

**User**

Let's go with Pico CSS. For gemini caching let's go per calender day. Gemini free tier limits are 250, which covers our data set, and it makes sense that relevant news may be different each morning (although it's not critical that it be truly real-time).

For the edit, can we check that the API doesn't support updating first? I doubt it does, but just in case. If it doesn't support updating, let's just overrwrite the data daily but put a note comment explaining that ideally we would update our external api. We should probably just have a single seed at init for the db, especially if the api is not possible to update. So we will not do a daily cron for that, just a cron for unlocking the cached data each day.

For test coverage, let's do our apis first (we will comment out the gemini description test though so we don't wear out our free tier rate limit just yet).

What do you think?

---

**Cursor**

Good thinking on all points. Let me verify if the API supports any write operations.

Confirmed - the API returns 404 for POST/PUT requests. The `access-control-allow-methods` header shows it *claims* to support those methods, but the actual endpoints don't exist. This is read-only.

## Revised Plan

Your approach makes sense:

1. **One-time seed at init** - Fetch from external API and populate DB on first startup only
2. **No daily sync cron** - Data is static, edits are local-only
3. **Daily cache invalidation cron** - Clear Gemini description cache at midnight UTC
4. **Comment in code** - Note that edits are local-only; ideally we'd sync back to source

### Final Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Docker Compose                          │
├─────────────────┬──────────────────────┬────────────────────┤
│   React + Vite  │    Fastify API       │    PostgreSQL      │
│   + Pico CSS    │                      │                    │
│                 │  Startup:            │  Tables:           │
│  - Player list  │  - Seed DB if empty  │  - players         │
│  - Sort by      │                      │  - player_         │
│    hits/HR      │  Cron (midnight):    │    descriptions    │
│  - Click for    │  - Clear old cached  │                    │
│    description  │    descriptions      │                    │
│  - Edit player  │                      │                    │
└─────────────────┴──────────────────────┴────────────────────┘
```

### Test Strategy
- API integration tests for `/api/players` endpoints
- Gemini description endpoint test (commented out to preserve rate limits)
- Database seeding logic test

---

I'll start implementation now. Let me set up the project structure.

---

**User**

For the Daily cache invalidation cron, I think it would be good to leave the last cache entry in there as a fallback, so we should just have a flag indicating whether or not to generate a fresh description. Does that make sense?

---

**Cursor**

That makes sense - instead of deleting cached descriptions, we keep them as fallbacks and use a flag to determine freshness. This way:

1. If today's description exists → use it
2. If no today's description but older one exists → generate new, but fallback to old if Gemini fails
3. If no cache at all → generate new

Let me revise the schema:

```sql
-- Cached Gemini descriptions (revised)
CREATE TABLE player_descriptions (
  id SERIAL PRIMARY KEY,
  player_name VARCHAR(100) NOT NULL UNIQUE,  -- One row per player
  description TEXT NOT NULL,
  generated_date DATE NOT NULL,              -- When this was generated
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

Then the logic in the description endpoint:

```javascript
async function getPlayerDescription(playerName, playerStats) {
  const today = new Date().toISOString().split('T')[0]; // UTC date
  
  // Check cache
  const cached = await db.query(
    'SELECT description, generated_date FROM player_descriptions WHERE player_name = $1',
    [playerName]
  );
  
  if (cached.rows.length > 0) {
    const { description, generated_date } = cached.rows[0];
    
    // Fresh cache - use it
    if (generated_date === today) {
      return { description, fromCache: true };
    }
    
    // Stale cache - try to regenerate, fallback to old
    try {
      const newDescription = await generateFromGemini(playerName, playerStats);
      await upsertDescription(playerName, newDescription, today);
      return { description: newDescription, fromCache: false };
    } catch (error) {
      console.error('Gemini failed, using stale cache:', error.message);
      return { description, fromCache: true, stale: true };
    }
  }
  
  // No cache at all - must generate
  const newDescription = await generateFromGemini(playerName, playerStats);
  await upsertDescription(playerName, newDescription, today);
  return { description: newDescription, fromCache: false };
}
```

This eliminates the need for a cron job entirely - the staleness check happens on-demand. The `generated_date` field acts as the freshness flag. Does this approach work for you, or would you prefer an explicit boolean `is_fresh` flag that a cron resets daily?

---

**User**

Yeah this looks great! Let's go ahead with the implementation

My bad. I had portmaster running which blocked pnpm. I ran the command manually and chose the use rolldown option.

---

**Cursor**

No problem! Let me check what was created and continue with the setup.

Client is set up. Let me continue with the server dependencies and create all the core files.

Now let me create the server files:

Now let me create the React frontend with Pico CSS:

Now let me write the API tests and create a README:

Now let me create the README and .env files:

Let me delete the default App.css since we're using Pico CSS, and run the tests:

The tests reveal an issue - the mocks aren't being cleared between tests properly. Let me fix the tests:

The test logic needs a small fix - `WHERE id = $3` is expected (it's the WHERE clause, not setting id). Let me fix that test:

All tests pass. Let me also update the main.jsx to remove the App.css import and verify the client builds:

Good, that's fine - App.css wasn't imported in main.jsx. Let me check if it was imported in App.jsx:

Good - no App.css import. Let me verify the client builds:

Implementation is complete. Let me show you the final project structure:

The implementation is complete. Here's a summary of what was built:

## Project Summary

### Structure
```
fraction-assessment/
├── docker-compose.yml          # Orchestrates DB, API, and Client
├── README.md                   # Project documentation
├── .env.example                # Environment template
├── .gitignore
├── server/                     # Fastify API
│   ├── src/
│   │   ├── index.js            # Entry point with startup/seeding
│   │   ├── routes/players.js   # REST endpoints
│   │   ├── services/
│   │   │   ├── gemini.js       # AI descriptions with caching
│   │   │   └── seeder.js       # One-time DB seed from external API
│   │   └── db/pool.js          # PostgreSQL connection
│   ├── tests/players.test.js   # API tests (14 passing)
│   └── db/init.sql             # Schema
└── client/                     # React + Pico CSS
    └── src/
        ├── App.jsx             # Main app with state management
        ├── index.css           # Pico CSS + custom styles
        └── components/
            ├── PlayerTable.jsx # Sortable player list
            ├── PlayerModal.jsx # Player details + AI description
            └── EditModal.jsx   # Edit form
```

### Key Features Implemented
1. **Pagination**: Server-side with configurable page size
2. **Sorting**: By hits or home runs (click column headers)
3. **AI Descriptions**: Gemini-powered with daily cache + stale fallback
4. **Edit**: Local-only edits with note about external API limitation
5. **Tests**: 14 passing API tests (Gemini test commented out)

### To Run Locally

1. Create `.env` file with your Gemini API key:
```bash
cp .env.example .env
# Add your GEMINI_API_KEY
```

2. Start with Docker:
```bash
docker compose up --build
```

3. Access at http://localhost:5173

Or for development without Docker, start PostgreSQL separately and run `pnpm dev` in both `server/` and `client/` directories.

