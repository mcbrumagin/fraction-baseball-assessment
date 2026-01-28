import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { initDb, getPool } from './db/pool.js';
import { seedDatabase } from './services/seeder.js';
import { seedPlayerImages } from './services/wikimedia.js';
import playerRoutes from './routes/players.js';

const fastify = Fastify({
  logger: true
});

// Register CORS
await fastify.register(cors, {
  origin: true
});

// Register routes
fastify.register(playerRoutes, { prefix: '/api/players' });

// Health check
fastify.get('/api/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

const start = async () => {
  try {
    // Initialize database connection
    await initDb();
    
    // Seed database if empty (one-time on first startup)
    await seedDatabase();
    
    const port = process.env.PORT || 3000;
    const host = process.env.HOST || '0.0.0.0';
    
    await fastify.listen({ port, host });
    fastify.log.info(`Server running on http://${host}:${port}`);
    
    // Start background image seeding after server is running
    // This runs asynchronously and won't block the server
    seedPlayerImages().catch(err => {
      fastify.log.error('Image seeding error:', err);
    });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

// Graceful shutdown
const shutdown = async () => {
  fastify.log.info('Shutting down...');
  await fastify.close();
  const pool = getPool();
  await pool.end();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start();
