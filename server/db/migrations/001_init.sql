CREATE TABLE IF NOT EXISTS projects (
  id integer PRIMARY KEY,
  name text NOT NULL,
  folder_path text NOT NULL,
  branch text,
  created_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id integer PRIMARY KEY,
  project_id integer NOT NULL REFERENCES projects(id),
  prompt text NOT NULL,
  status text NOT NULL,
  created_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS steps (
  id integer PRIMARY KEY,
  task_id integer NOT NULL REFERENCES tasks(id),
  worker_id text,
  description text NOT NULL,
  status text NOT NULL,
  commit_sha text,
  created_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS memory_entries (
  id integer PRIMARY KEY,
  task_id integer NOT NULL REFERENCES tasks(id),
  worker_id text,
  kind text NOT NULL CHECK (kind IN ('decision', 'note', 'result')),
  body text NOT NULL,
  created_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS approvals (
  id integer PRIMARY KEY,
  step_id integer NOT NULL REFERENCES steps(id),
  action text NOT NULL CHECK (action IN ('shell', 'delete')),
  target text NOT NULL,
  decision text NOT NULL,
  decided_at text NOT NULL
);

CREATE TABLE IF NOT EXISTS model_calls (
  id integer PRIMARY KEY,
  step_id integer NOT NULL REFERENCES steps(id),
  routed_via text,
  status_code integer NOT NULL,
  duration_ms integer NOT NULL,
  created_at text NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_steps_task_id ON steps(task_id);

CREATE INDEX IF NOT EXISTS idx_memory_entries_task_created
  ON memory_entries(task_id, created_at);

CREATE TRIGGER IF NOT EXISTS memory_entries_no_update
BEFORE UPDATE ON memory_entries
BEGIN
  SELECT RAISE(ABORT, 'memory_entries are append-only');
END;

CREATE TRIGGER IF NOT EXISTS memory_entries_no_delete
BEFORE DELETE ON memory_entries
BEGIN
  SELECT RAISE(ABORT, 'memory_entries are append-only');
END;
