CREATE TYPE job_status AS ENUM ('pending','processing','completed','failed');

CREATE TABLE jobs(
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}',
    status job_status NOT NULL DEFAULT 'pending',

    attempts INTEGER NOT NULL DEFAULT 0,
    max_attempts INTEGER NOT NULL DEFAULT 3,

    run_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),

    locked_at TIMESTAMP WITH TIME ZONE,
    locked_by TEXT, -- WORKER ID

    failed_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_jobs_polling ON jobs (status, run_at) WHERE status = 'pending';