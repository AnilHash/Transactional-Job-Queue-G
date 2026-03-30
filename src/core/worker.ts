import { registry } from "../jobs/index.js";
import { pool } from "./db.js";

export async function claimJob(workerId: string) {
  const sql = `
    UPDATE jobs
    SET
        status = 'processing',
        locked_at = NOW(),
        locked_by = $1,
        attempts = attempts + 1,
    WHERE id = (
        SELECT id
        FROM jobs
        WHERE status = 'pending'
            AND run_at <= NOW()
        ORDER BY run_at ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED
    )
        RETURNING *;
`;
  const result = await pool.query(sql, [workerId]);
  return result.rows[0] || null;
}
const WORKER_ID = `worker-${Math.random().toString(36).substring(2, 11)}`;
export async function startWorker() {
  console.log(`Worker ${WORKER_ID} starting...`);

  while (true) {
    try {
      const job = await claimJob(WORKER_ID);

      if (job) {
        const handler = registry[job.type];

        if (!handler) {
          console.error(`No handler found for job type: ${job.type}`);
          await pool.query(
            "UPDATE jobs SET status = 'failed', failed_reason = $1 WHERE id = $2",
            ["No handler registered", job.id],
          );
          continue;
        }
        console.log(
          `[${WORKER_ID} Processing job ${job.id} of type ${job.type}]`,
        );
        try {
          await handler(job.payload);

          await pool.query(
            "UPDATE jobs SET status = 'completed', locked_at = NULL, locked_by = NULL WHERE id = $1",
            [job.id],
          );
          console.log(`[${WORKER_ID}] Completed job - ${job.id}`);
        } catch (err: unknown) {
          const isLastAttempt = job.attempts >= job.max_attempts;

          if (isLastAttempt) {
            //Permanent failure
            await pool.query(
              "UPDATE jobs SET status = 'failed', failed_reason = $1, locked_at = NULL, locked_by = NULL WHERE id = $2",
              [err.message, job.id],
            );
          } else {
            const backoffSeconds = Math.pow(2, job.attempts) * 10;
            const nextRun = new Date(Date.now() + backoffSeconds * 1000);

            await pool.query(
              `UPDATE jobs SET status = 'pending', run_at = $1,failed_reason = $2,locked_at = NULL, locked_by = NULL WHERE id = $3`,
              [nextRun, err.message, job.id],
            );
            console.log(
              `Job ${job.id} failed. Retrying at ${nextRun.toISOString()}`,
            );
          }
        }
      }
    } catch (err) {
      console.error(`[${WORKER_ID}] Error in worker loop:`, err);
      await new Promise((res) => setTimeout(res, 5000));
    }
  }
}
