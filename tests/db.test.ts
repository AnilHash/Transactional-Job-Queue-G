import { describe, it, expect, beforeAll } from "vitest";
import { pool } from "../src/core/db";

describe("Database Connection", () => {
  it("should connect to the database and return the current time", async () => {
    const res = await pool.query("SELECT NOW()");
    expect(res.rows[0].now).toBeDefined();
  });

  it("should have the jobs table created", async () => {
    const res = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'jobs'
      );
    `);
    expect(res.rows[0].exists).toBe(true);
  });
});
