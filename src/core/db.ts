import { Pool, PoolConfig } from "pg";
import "dotenv/config";

// Connection configuration using environment variables
const poolConfig: PoolConfig = {
  connectionString: process.env.DATABASE_URL,
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

export const pool = new Pool(poolConfig);

// Helper to execute queries with automatic logging
export const query = (text: string, params?: any[]) => {
  return pool.query(text, params);
};
