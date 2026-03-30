import { pool } from "../src/core/db.js";
import { enqueue } from "../src/core/queue.js";
import { getQueueStats } from "../src/core/stats";

async function runStressTest() {
  const JOB_COUNT = 10000;
  console.log(`Starting Stress Test: Enqueuing ${JOB_COUNT} jobs...`);

  await pool.query("DELETE FROM jobs");

  const startEnqueue = Date.now();
  for (let i = 0; i < JOB_COUNT; i++) {
    await enqueue({
      type: "webhook_delivery",
      payload: { attempt: i, url: "https://api.test.com/hook" },
      idempotencyKey: `stress_test_${i}`,
    });
  }
  console.log(`Enqueued ${JOB_COUNT} jobs in ${Date.now() - startEnqueue}ms`);

  console.log("Waiting for workers to process");
  const startProcessing = Date.now();

  const interval = setInterval(async () => {
    const stats = await getQueueStats();

    const progress = ((Number(stats.completed) / JOB_COUNT) * 100).toFixed(1);

    console.log(
      `Progress: ${progress}% | Pending: ${stats.pending} | Processing: ${stats.processing}`,
    );

    if (Number(stats.completed) >= JOB_COUNT) {
      clearInterval(interval);
      const totalTime = (Date.now() - startProcessing) / 1000;
      console.log(`\n TEST COMPLETE`);
      console.log(`Total Processing Time: ${totalTime}s`);
      console.log(`Throughput: ${(JOB_COUNT / totalTime).toFixed(2)}`);
      process.exit(0);
    }
  }, 1000);
}

runStressTest().catch(console.error);
