import { query } from '../db/pool.js';
import { getPlayerDescription } from '../services/gemini.js';

/**
 * Player routes
 * @param {import('fastify').FastifyInstance} fastify
 */
export default async function playerRoutes(fastify) {
  
  // GET /api/players - List players with pagination and sorting
  fastify.get('/', async (request, reply) => {
    const {
      page = 1,
      limit = 20,
      sort = 'hits',
      order = 'desc'
    } = request.query;
    
    // Validate sort column to prevent SQL injection
    const validSortColumns = ['hits', 'home_runs', 'player_name', 'avg', 'games'];
    const sortColumn = validSortColumns.includes(sort) ? sort : 'hits';
    const sortOrder = order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';
    
    const offset = (Math.max(1, parseInt(page)) - 1) * parseInt(limit);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    
    // Get total count
    const countResult = await query('SELECT COUNT(*) FROM players');
    const total = parseInt(countResult.rows[0].count);
    
    // Get paginated players
    const playersResult = await query(
      `SELECT * FROM players 
       ORDER BY ${sortColumn} ${sortOrder} NULLS LAST
       LIMIT $1 OFFSET $2`,
      [limitNum, offset]
    );
    
    return {
      data: playersResult.rows,
      pagination: {
        page: parseInt(page),
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    };
  });
  
  // GET /api/players/:id - Get single player
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params;
    
    const result = await query(
      'SELECT * FROM players WHERE id = $1',
      [id]
    );
    
    if (result.rows.length === 0) {
      return reply.status(404).send({ error: 'Player not found' });
    }
    
    return result.rows[0];
  });
  
  // GET /api/players/:id/description - Get or generate player description
  fastify.get('/:id/description', async (request, reply) => {
    const { id } = request.params;
    
    // Get player data
    const playerResult = await query(
      'SELECT * FROM players WHERE id = $1',
      [id]
    );
    
    if (playerResult.rows.length === 0) {
      return reply.status(404).send({ error: 'Player not found' });
    }
    
    const player = playerResult.rows[0];
    
    try {
      const descriptionData = await getPlayerDescription(player);
      return descriptionData;
    } catch (error) {
      fastify.log.error('Error getting player description:', error);
      return reply.status(500).send({ 
        error: 'Failed to generate description',
        message: error.message 
      });
    }
  });
  
  // PUT /api/players/:id - Update player data
  // NOTE: Edits are local-only. The external API does not support updates.
  // Ideally, we would sync changes back to the source API.
  fastify.put('/:id', async (request, reply) => {
    const { id } = request.params;
    const updates = request.body;
    
    // Validate player exists
    const existingResult = await query(
      'SELECT * FROM players WHERE id = $1',
      [id]
    );
    
    if (existingResult.rows.length === 0) {
      return reply.status(404).send({ error: 'Player not found' });
    }
    
    // Build dynamic update query
    const allowedFields = [
      'position', 'games', 'at_bat', 'runs', 'hits', 'doubles',
      'triples', 'home_runs', 'rbi', 'walks', 'strikeouts',
      'stolen_bases', 'caught_stealing', 'avg', 'obp', 'slg', 'ops'
    ];
    
    const setClauses = [];
    const values = [];
    let paramIndex = 1;
    
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        setClauses.push(`${field} = $${paramIndex}`);
        values.push(updates[field]);
        paramIndex++;
      }
    }
    
    if (setClauses.length === 0) {
      return reply.status(400).send({ error: 'No valid fields to update' });
    }
    
    // Add updated_at
    setClauses.push(`updated_at = NOW()`);
    
    // Add id as final parameter
    values.push(id);
    
    const updateQuery = `
      UPDATE players 
      SET ${setClauses.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;
    
    const result = await query(updateQuery, values);
    
    return result.rows[0];
  });
}
