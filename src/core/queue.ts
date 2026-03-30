import { PoolClient } from "pg";
import { pool } from "./db.js";

interface EnqueueOptions {
  type: string;
  payload: object;
  runAt?: Date;
  idempotencyKey?: string;
  client?: PoolClient;
}

export async function enqueue({
  type,
  payload,
  runAt,
  idempotencyKey,
  client,
}: EnqueueOptions) {
  const db = client || pool;

  const sql = `
            INSERT INTO jobs (type, payload, run_at, idempotency_key)
            VALUES ($1,$2,$3,$4)
            ON CONFLICT (type, idempotency_key) WHERE idempotency_key IS NOT NULL DO NOTHING
            RETURNING id;
    `;

  const values = [
    type,
    JSON.stringify(payload),
    runAt || new Date(),
    idempotencyKey || null,
  ];

  const result = await db.query(sql, values);

  return result.rows[0]?.id || null;
}

async function registerUser(email: string) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const userResult = await client.query(
      "INSERT INTO users (email) VALUES ($1) RETURNING id",
      [email],
    );
    const userId = userResult.rows[0].id;
    await enqueue({
      type: "send_welcome_email",
      payload: { userId, email },
      client,
    });
    await client.query("COMMIT");

    console.log("User created and job enqueued atomically.");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Registration failed, no job was enqueued: ", err);
    throw err;
  } finally {
    client.release();
  }
}
