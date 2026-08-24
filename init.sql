-- Schema initialization script for priority queue
CREATE TABLE IF NOT EXISTS priority_queue (
    id VARCHAR(255) PRIMARY KEY,
    priority NUMERIC NOT NULL,
    payload JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Compound B-Tree index for O(log N) sorting and FIFO tie-breaking
CREATE INDEX IF NOT EXISTS idx_priority_queue_order 
ON priority_queue (priority ASC, created_at ASC);