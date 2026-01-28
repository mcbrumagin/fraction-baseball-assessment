import { query } from '../db/pool.js';

const EXTERNAL_API_URL = 'https://api.hirefraction.com/api/test/baseball';

/**
 * Fetches player data from the external API
 */
const fetchExternalData = async () => {
  console.log('Fetching player data from external API...');
  const response = await fetch(EXTERNAL_API_URL);
  
  if (!response.ok) {
    throw new Error(`External API error: ${response.status}`);
  }
  
  return response.json();
};

/**
 * Maps external API data to our database schema
 * Note: The external API has some mislabeled fields
 */
const mapPlayerData = (player) => {
  // Handle caught stealing which can be "--" for missing data
  const caughtStealing = player['Caught stealing'] === '--' 
    ? null 
    : parseInt(player['Caught stealing']) || null;
    
  return {
    player_name: player['Player name'],
    position: player['position'],
    games: player['Games'],
    at_bat: player['At-bat'],
    runs: player['Runs'],
    hits: player['Hits'],
    doubles: player['Double (2B)'],
    triples: player['third baseman'], // Note: API mislabels triples as "third baseman"
    home_runs: player['home run'],
    rbi: player['run batted in'],
    walks: player['a walk'],
    strikeouts: player['Strikeouts'],
    stolen_bases: player['stolen base'],
    caught_stealing: caughtStealing,
    avg: player['AVG'],
    obp: player['On-base Percentage'],
    slg: player['Slugging Percentage'],
    ops: player['On-base Plus Slugging'],
  };
};

/**
 * Seeds the database with player data from the external API.
 * Only runs if the players table is empty (one-time initialization).
 * 
 * NOTE: Edits made through our API are local-only.
 * Ideally, we would sync changes back to the external API,
 * but it does not support write operations (POST/PUT return 404).
 */
export const seedDatabase = async () => {
  // Check if data already exists
  const result = await query('SELECT COUNT(*) FROM players');
  const count = parseInt(result.rows[0].count);
  
  if (count > 0) {
    console.log(`Database already seeded with ${count} players. Skipping.`);
    return;
  }
  
  console.log('Seeding database...');
  
  const externalData = await fetchExternalData();
  console.log(`Fetched ${externalData.length} players from external API`);
  
  // Insert players in a transaction
  const insertQuery = `
    INSERT INTO players (
      player_name, position, games, at_bat, runs, hits,
      doubles, triples, home_runs, rbi, walks, strikeouts,
      stolen_bases, caught_stealing, avg, obp, slg, ops
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18
    )
    ON CONFLICT (player_name) DO NOTHING
  `;
  
  let inserted = 0;
  for (const player of externalData) {
    const mapped = mapPlayerData(player);
    await query(insertQuery, [
      mapped.player_name,
      mapped.position,
      mapped.games,
      mapped.at_bat,
      mapped.runs,
      mapped.hits,
      mapped.doubles,
      mapped.triples,
      mapped.home_runs,
      mapped.rbi,
      mapped.walks,
      mapped.strikeouts,
      mapped.stolen_bases,
      mapped.caught_stealing,
      mapped.avg,
      mapped.obp,
      mapped.slg,
      mapped.ops,
    ]);
    inserted++;
  }
  
  console.log(`Successfully seeded ${inserted} players`);
};
