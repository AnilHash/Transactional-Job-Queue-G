import Fastify from "fastify";
import { z } from "zod";
import { enqueue } from "../core/queue.js";
import { request } from "node:http";
import { getQueueStats } from "../core/stats.js";

const fastify = Fastify({ logger: true });

const EnqueueSchema = z.object({
  type: z.string().min(1),
  payload: z.record(z.any(), z.any()),
  idempotencyKey: z.string().optional(),
  delaySeconds: z.number().min(0).optional(),
});

fastify.post("/enqueue", async (request, response) => {
  // Validate input
  const parseResult = EnqueueSchema.safeParse(request.body);

  console.log("here", parseResult);

  if (!parseResult.success) {
    return response.status(400).send({ error: parseResult.error.format() });
  }

  const { type, payload, idempotencyKey, delaySeconds } = parseResult.data;

  const runAt = delaySeconds
    ? new Date(Date.now() + delaySeconds * 1000)
    : new Date();

  const jobId = await enqueue({
    type,
    payload,
    idempotencyKey,
    runAt,
  });
  return {
    success: true,
    jobId: jobId || "duplicate_ignored",
  };
});

fastify.get("/stats", async (request, reponse) => {
  const stats = await getQueueStats();

  const queueAgeSeconds = stats.oldest_job_at
    ? Math.floor((Date.now() - new Date(stats.oldest_job_at).getTime()) / 1000)
    : 0;

  return {
    ...stats,
    queue_age_seconds: queueAgeSeconds,
    status: stats.failed > 10 ? "warning" : "healthy",
  };
});

export const startApi = async () => {
  try {
    await fastify.listen({ port: 3000, host: "0.0.0.0" });
    console.log("server running");
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};
