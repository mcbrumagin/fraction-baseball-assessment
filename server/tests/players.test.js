import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import playerRoutes from '../src/routes/players.js';

// Mock the database pool
vi.mock('../src/db/pool.js', () => ({
  query: vi.fn(),
  getPool: vi.fn(),
  initDb: vi.fn()
}));

// Mock the gemini service
vi.mock('../src/services/gemini.js', () => ({
  getPlayerDescription: vi.fn()
}));

import { query } from '../src/db/pool.js';
import { getPlayerDescription } from '../src/services/gemini.js';

describe('Player API Routes', () => {
  let fastify;

  const mockPlayers = [
    {
      id: 1,
      player_name: 'B Bonds',
      position: 'LF',
      games: 2986,
      at_bat: 9847,
      runs: 2227,
      hits: 2935,
      doubles: 601,
      triples: 77,
      home_runs: 762,
      rbi: 1996,
      walks: 2558,
      strikeouts: 1539,
      stolen_bases: 514,
      caught_stealing: 141,
      avg: 0.298,
      obp: 0.444,
      slg: 0.607,
      ops: 1.051
    },
    {
      id: 2,
      player_name: 'H Aaron',
      position: 'RF',
      games: 3298,
      at_bat: 12364,
      runs: 2174,
      hits: 3771,
      doubles: 624,
      triples: 98,
      home_runs: 755,
      rbi: 2297,
      walks: 1402,
      strikeouts: 1383,
      stolen_bases: 240,
      caught_stealing: 73,
      avg: 0.305,
      obp: 0.374,
      slg: 0.555,
      ops: 0.929
    }
  ];

  beforeAll(async () => {
    fastify = Fastify();
    await fastify.register(cors);
    await fastify.register(playerRoutes, { prefix: '/api/players' });
    await fastify.ready();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterAll(async () => {
    await fastify.close();
  });

  describe('GET /api/players', () => {
    it('should return paginated players with default sorting', async () => {
      query.mockResolvedValueOnce({ rows: [{ count: '2' }] });
      query.mockResolvedValueOnce({ rows: mockPlayers });

      const response = await fastify.inject({
        method: 'GET',
        url: '/api/players'
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      
      expect(body.data).toHaveLength(2);
      expect(body.pagination).toEqual({
        page: 1,
        limit: 20,
        total: 2,
        totalPages: 1
      });
    });

    it('should support sorting by hits descending', async () => {
      query.mockResolvedValueOnce({ rows: [{ count: '2' }] });
      query.mockResolvedValueOnce({ rows: mockPlayers });

      const response = await fastify.inject({
        method: 'GET',
        url: '/api/players?sort=hits&order=desc'
      });

      expect(response.statusCode).toBe(200);
      
      // Verify the query was called with correct ORDER BY
      const queryCall = query.mock.calls[1][0];
      expect(queryCall).toContain('ORDER BY hits DESC');
    });

    it('should support sorting by home_runs ascending', async () => {
      query.mockResolvedValueOnce({ rows: [{ count: '2' }] });
      query.mockResolvedValueOnce({ rows: mockPlayers });

      const response = await fastify.inject({
        method: 'GET',
        url: '/api/players?sort=home_runs&order=asc'
      });

      expect(response.statusCode).toBe(200);
      
      const queryCall = query.mock.calls[1][0];
      expect(queryCall).toContain('ORDER BY home_runs ASC');
    });

    it('should reject invalid sort columns', async () => {
      query.mockResolvedValueOnce({ rows: [{ count: '2' }] });
      query.mockResolvedValueOnce({ rows: mockPlayers });

      const response = await fastify.inject({
        method: 'GET',
        url: '/api/players?sort=malicious_column'
      });

      expect(response.statusCode).toBe(200);
      
      // Should default to 'hits' when invalid column provided
      const queryCall = query.mock.calls[1][0];
      expect(queryCall).toContain('ORDER BY hits');
    });

    it('should paginate correctly', async () => {
      query.mockResolvedValueOnce({ rows: [{ count: '50' }] });
      query.mockResolvedValueOnce({ rows: mockPlayers });

      const response = await fastify.inject({
        method: 'GET',
        url: '/api/players?page=2&limit=10'
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      
      expect(body.pagination).toEqual({
        page: 2,
        limit: 10,
        total: 50,
        totalPages: 5
      });
      
      // Verify OFFSET is correct (page 2 with limit 10 = offset 10)
      const queryParams = query.mock.calls[1][1];
      expect(queryParams).toEqual([10, 10]);
    });
  });

  describe('GET /api/players/:id', () => {
    it('should return a single player', async () => {
      query.mockResolvedValueOnce({ rows: [mockPlayers[0]] });

      const response = await fastify.inject({
        method: 'GET',
        url: '/api/players/1'
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      
      expect(body.player_name).toBe('B Bonds');
      expect(body.home_runs).toBe(762);
    });

    it('should return 404 for non-existent player', async () => {
      query.mockResolvedValueOnce({ rows: [] });

      const response = await fastify.inject({
        method: 'GET',
        url: '/api/players/999'
      });

      expect(response.statusCode).toBe(404);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('Player not found');
    });
  });

  describe('PUT /api/players/:id', () => {
    it('should update player stats', async () => {
      const updatedPlayer = { ...mockPlayers[0], hits: 3000 };
      
      query.mockResolvedValueOnce({ rows: [mockPlayers[0]] }); // Check exists
      query.mockResolvedValueOnce({ rows: [updatedPlayer] }); // Update result

      const response = await fastify.inject({
        method: 'PUT',
        url: '/api/players/1',
        payload: { hits: 3000 }
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.hits).toBe(3000);
    });

    it('should return 404 when updating non-existent player', async () => {
      query.mockResolvedValueOnce({ rows: [] });

      const response = await fastify.inject({
        method: 'PUT',
        url: '/api/players/999',
        payload: { hits: 3000 }
      });

      expect(response.statusCode).toBe(404);
    });

    it('should return 400 when no valid fields provided', async () => {
      query.mockResolvedValueOnce({ rows: [mockPlayers[0]] });

      const response = await fastify.inject({
        method: 'PUT',
        url: '/api/players/1',
        payload: { invalid_field: 'test' }
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toBe('No valid fields to update');
    });

    it('should only update allowed fields', async () => {
      const updatedPlayer = { ...mockPlayers[0], home_runs: 800, avg: 0.310 };
      
      query.mockResolvedValueOnce({ rows: [mockPlayers[0]] });
      query.mockResolvedValueOnce({ rows: [updatedPlayer] });

      const response = await fastify.inject({
        method: 'PUT',
        url: '/api/players/1',
        payload: {
          home_runs: 800,
          avg: 0.310,
          player_name: 'Should Not Change', // Not allowed
          id: 999 // Not allowed
        }
      });

      expect(response.statusCode).toBe(200);
      
      // Verify the query only includes allowed fields in SET clause
      const updateQuery = query.mock.calls[1][0];
      expect(updateQuery).not.toContain('player_name');
      // id is in WHERE clause which is fine, but not in SET clause
      expect(updateQuery).toContain('SET home_runs');
      expect(updateQuery).toContain('avg');
      expect(updateQuery).not.toContain('SET id');
    });
  });

  describe('GET /api/players/:id/description', () => {
    it('should return player description from Gemini', async () => {
      query.mockResolvedValueOnce({ rows: [mockPlayers[0]] });
      
      getPlayerDescription.mockResolvedValueOnce({
        description: 'Barry Bonds is one of the greatest players...',
        fromCache: false,
        generatedDate: '2026-01-27'
      });

      const response = await fastify.inject({
        method: 'GET',
        url: '/api/players/1/description'
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      
      expect(body.description).toContain('Barry Bonds');
      expect(body.fromCache).toBe(false);
    });

    it('should return cached description', async () => {
      query.mockResolvedValueOnce({ rows: [mockPlayers[0]] });
      
      getPlayerDescription.mockResolvedValueOnce({
        description: 'Cached description...',
        fromCache: true,
        generatedDate: '2026-01-27'
      });

      const response = await fastify.inject({
        method: 'GET',
        url: '/api/players/1/description'
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      
      expect(body.fromCache).toBe(true);
    });

    it('should return 404 for non-existent player', async () => {
      query.mockResolvedValueOnce({ rows: [] });

      const response = await fastify.inject({
        method: 'GET',
        url: '/api/players/999/description'
      });

      expect(response.statusCode).toBe(404);
    });

    // NOTE: This test is commented out to preserve Gemini API rate limits.
    // Uncomment when you need to verify actual Gemini integration.
    /*
    it('should actually call Gemini API', async () => {
      // This would test the real Gemini integration
      // Requires GEMINI_API_KEY to be set
    });
    */
  });
});
