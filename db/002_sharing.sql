-- Who shared a project with each team member, when, and what they are responsible for.
ALTER TABLE project_members ADD COLUMN added_by uuid REFERENCES members(id);
ALTER TABLE project_members ADD COLUMN added_at timestamptz;
ALTER TABLE project_members ALTER COLUMN added_at SET DEFAULT now();
ALTER TABLE project_members ADD COLUMN task text NOT NULL DEFAULT '';
-- Only a project's admin or the superadmin can share it, so where they are the same person the sharer is certain.
UPDATE project_members pm SET added_by = p.admin_id FROM projects p JOIN members a ON a.id = p.admin_id AND a.role = 'superadmin' WHERE p.id = pm.project_id;
