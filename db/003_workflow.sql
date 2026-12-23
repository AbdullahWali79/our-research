-- Journal submission history. A project has at most one open submission; finished ones stay as the record.
CREATE TABLE submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  journal text NOT NULL,
  manuscript_id text NOT NULL DEFAULT '',
  submitted_on date NOT NULL,
  status text NOT NULL DEFAULT 'under_review'
    CHECK (status IN ('under_review','minor_revision','major_revision','accepted','rejected','withdrawn')),
  created_by uuid NOT NULL REFERENCES members(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX submissions_project ON submissions (project_id, created_at DESC);
CREATE UNIQUE INDEX one_open_submission ON submissions (project_id) WHERE status IN ('under_review','minor_revision','major_revision');

-- Every decision and resubmission, so several revision rounds each keep their own reviewer comments.
CREATE TABLE submission_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('minor_revision','major_revision','accepted','rejected','withdrawn','resubmitted')),
  happened_on date NOT NULL,
  comments text NOT NULL DEFAULT '',
  actor_id uuid NOT NULL REFERENCES members(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX submission_events_submission ON submission_events (submission_id, created_at);

-- Each member's responsibility becomes a task with its own deadline and done state.
ALTER TABLE project_members ADD COLUMN task_deadline date;
ALTER TABLE project_members ADD COLUMN task_done_at timestamptz;

-- Set while the holder has not yet accepted the project: who handed it over, and so who it returns to.
ALTER TABLE projects ADD COLUMN handover_from uuid REFERENCES members(id);
