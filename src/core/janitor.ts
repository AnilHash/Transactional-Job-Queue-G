import { pool } from "./db.js";

const VISIBILITY_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

export async function rescueZombieJobs() {
  const timeoutThreshold = new Date(Date.now() - VISIBILITY_TIMEOUT_MS);

  const sql = `
    UPDATE jobs
    SET
        status = 'pending',
        locked_by = NULL,
        locked_at = NULL,
        failed_reason = 'Worker timed out'
    WHERE status = 'processing'
        AND locked_at < $1
    RETURNING id;
    `;
  const result = await pool.query(sql, [timeoutThreshold]);
  if (result.rowCount! > 0) {
    console.warn(`[Janitor] Rescued ${result.rowCount} zombie jobs.`);
  }
}

export function startJanitor() {
  //Run every 30 seconds
  setInterval(async () => {
    try {
      await rescueZombieJobs();
    } catch (err) {
      console.error("Janitor failed: ", err);
    }
  }, 30000);
}
