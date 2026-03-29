import { PoolClient } from "pg";
import { pool } from "./db.js";

interface EnqueueOptions {
    type: string;
    payload: object;
    runAt?: Date;
    idempotencyKey?: string;
    client?: PoolClient
}

export async function enqueue({type,payload,runAt, idempotencyKey, client}:EnqueueOptions){
    const db = client || pool;

    const sql = `
            INSERT INTO jobs (type, payload, run_at, idempotency_key)
            VALUES ($1,$2,$3,$4)
            ON CONFLICT (type, idempotency_key) DO NOTHING
            RETURNING id;
    `;

    const values = [
        type, 
        JSON.stringify(payload),
        runAt || new Date(),
        idempotencyKey || null
    ];

    const result = await db.query(sql,values);
    
    return result.rows[0]?.id || null
}