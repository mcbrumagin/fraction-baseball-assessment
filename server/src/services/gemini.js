import { GoogleGenerativeAI } from '@google/generative-ai';
import { query } from '../db/pool.js';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

/**
 * Gets today's date in UTC as YYYY-MM-DD
 */
const getTodayUTC = () => {
  return new Date().toISOString().split('T')[0];
};

/**
 * Generates a player description using Gemini AI
 */
const generateFromGemini = async (player) => {
  // TODO configurable model, or autoselect fast model
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  
  const prompt = `Write a brief, engaging 2-3 paragraph description of the baseball player ${player.player_name}. 
Aim for 2-4 sentences per paragraph, and no more than 150 words total (unless absolutely necessary).
Focus on what makes this player notable and their place in baseball history. 
Keep the tone informative but accessible to casual fans.
Optionally, include information about their career achievements based on these statistics:
- Position: ${player.position}
- Games Played: ${player.games}
- Hits: ${player.hits}
- Home Runs: ${player.home_runs}
- Batting Average: ${player.avg}
- RBIs: ${player.rbi}
- OPS: ${player.ops}
Do not make up specific dates or events that aren't clearly implied by the statistics.`;

  const result = await model.generateContent(prompt);
  return result.response.text();
};

/**
 * Upserts a player description in the cache
 */
const upsertDescription = async (playerName, description, date) => {
  await query(
    `INSERT INTO player_descriptions (player_name, description, generated_date, updated_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (player_name) 
     DO UPDATE SET description = $2, generated_date = $3, updated_at = NOW()`,
    [playerName, description, date]
  );
};

/**
 * Gets a player description, using cache with daily freshness check.
 * 
 * Logic:
 * 1. If today's description exists → use it (fresh cache)
 * 2. If older description exists → try to regenerate, fallback to old if Gemini fails
 * 3. If no cache at all → generate new
 * 
 * @param {Object} player - Player data from database
 * @returns {Object} - { description, fromCache, stale? }
 */
export const getPlayerDescription = async (player) => {
  const today = getTodayUTC();
  
  // Check cache
  const cached = await query(
    'SELECT description, generated_date FROM player_descriptions WHERE player_name = $1',
    [player.player_name]
  );
  
  if (cached.rows.length > 0) {
    const { description, generated_date } = cached.rows[0];
    const cachedDate = generated_date instanceof Date 
      ? generated_date.toISOString().split('T')[0]
      : generated_date;
    
    // Fresh cache - use it
    if (cachedDate === today) {
      return { 
        description, 
        fromCache: true,
        generatedDate: cachedDate
      };
    }
    
    // Stale cache - try to regenerate, fallback to old
    try {
      console.log(`Regenerating description for ${player.player_name} (cache from ${cachedDate})`);
      const newDescription = await generateFromGemini(player);
      await upsertDescription(player.player_name, newDescription, today);
      return { 
        description: newDescription, 
        fromCache: false,
        generatedDate: today
      };
    } catch (error) {
      console.error(`Gemini failed for ${player.player_name}, using stale cache:`, error.message);
      return { 
        description, 
        fromCache: true, 
        stale: true,
        generatedDate: cachedDate,
        error: 'Using cached description due to generation error'
      };
    }
  }
  
  // No cache at all - must generate
  console.log(`Generating new description for ${player.player_name}`);
  const newDescription = await generateFromGemini(player);
  await upsertDescription(player.player_name, newDescription, today);
  return { 
    description: newDescription, 
    fromCache: false,
    generatedDate: today
  };
};
