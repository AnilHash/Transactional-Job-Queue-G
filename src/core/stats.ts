import { pool } from "./db.js";

export async function getQueueStats() {
  const sql = `
    SELECT 
        COUNT(*) AS total,
        COUNT(*) FILTER (WHERE status = 'pending') AS pending,
        COUNT(*) FILTER (WHERE status = 'processing') AS processing,
        COUNT(*) FILTER (WHERE status = 'completed') AS completed,
        COUNT(*) FILTER (WHERE status = 'failed') AS failed,
        MIN(created_at) FILTER (WHERE status = 'pending') AS oldest_job_at
    FROM jobs;    
    `;

  const result = await pool.query(sql);
  return result.rows[0];
}
