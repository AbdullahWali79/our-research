-- Links anyone on a project adds for the others: drafts, data, papers. The project's own link stays in projects.url.
CREATE TABLE links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  added_by uuid NOT NULL REFERENCES members(id),
  url text NOT NULL,
  title text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX links_project ON links (project_id, created_at DESC);
