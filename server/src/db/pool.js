import pg from 'pg';
const { Pool } = pg;

let pool = null;

export const initDb = async () => {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });
  
  // Test connection
  const client = await pool.connect();
  try {
    await client.query('SELECT NOW()');
    console.log('Database connected successfully');
  } finally {
    client.release();
  }
  
  return pool;
};

export const getPool = () => {
  if (!pool) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return pool;
};

export const query = async (text, params) => {
  const pool = getPool();
  return pool.query(text, params);
};
