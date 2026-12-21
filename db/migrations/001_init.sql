-- Project Change Desk: initial schema
-- Every business table carries org_id so every query can be scoped to the caller's organisation.

CREATE TABLE organizations (
  id          SERIAL PRIMARY KEY,
  slug        TEXT UNIQUE NOT NULL,
  name        TEXT NOT NULL,
  settings    JSONB NOT NULL DEFAULT '{}'::jsonb,   -- branding, approval rules, limits
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id             SERIAL PRIMARY KEY,
  org_id         INT NOT NULL REFERENCES organizations(id),
  email          TEXT UNIQUE NOT NULL,
  name           TEXT NOT NULL,
  role           TEXT NOT NULL CHECK (role IN ('designer','reviewer','marketing','sales')),
  password_hash  TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE projects (
  id          SERIAL PRIMARY KEY,
  org_id      INT NOT NULL REFERENCES organizations(id),
  name        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (org_id, name)
);

-- Versions are append-only: a new upload gets the next version number, nothing is overwritten.
CREATE TABLE document_versions (
  id           SERIAL PRIMARY KEY,
  org_id       INT NOT NULL REFERENCES organizations(id),
  project_id   INT NOT NULL REFERENCES projects(id),
  version_no   INT NOT NULL,
  filename     TEXT NOT NULL,
  content      TEXT NOT NULL,
  uploaded_by  INT NOT NULL REFERENCES users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (project_id, version_no)
);

-- One AI comparison run between two versions. Status survives failures so it can be retried.
CREATE TABLE comparisons (
  id               SERIAL PRIMARY KEY,
  org_id           INT NOT NULL REFERENCES organizations(id),
  project_id       INT NOT NULL REFERENCES projects(id),
  from_version_id  INT NOT NULL REFERENCES document_versions(id),
  to_version_id    INT NOT NULL REFERENCES document_versions(id),
  status           TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','done','failed')),
  error            TEXT,
  raw_response     TEXT,
  model            TEXT,
  attempts         INT NOT NULL DEFAULT 0,
  created_by       INT NOT NULL REFERENCES users(id),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE changes (
  id                SERIAL PRIMARY KEY,
  org_id            INT NOT NULL REFERENCES organizations(id),
  project_id        INT NOT NULL REFERENCES projects(id),
  comparison_id     INT NOT NULL REFERENCES comparisons(id),
  field             TEXT NOT NULL,
  old_value         TEXT,
  new_value         TEXT,
  evidence_old      TEXT,
  evidence_new      TEXT,
  departments       TEXT[] NOT NULL DEFAULT '{}',
  suggested_action  TEXT,
  uncertain         BOOLEAN NOT NULL DEFAULT false,
  uncertainty_note  TEXT,
  status            TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  is_current        BOOLEAN NOT NULL DEFAULT false,   -- only approved changes can become current
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Full decision history (never updated, only inserted).
CREATE TABLE change_decisions (
  id           SERIAL PRIMARY KEY,
  org_id       INT NOT NULL REFERENCES organizations(id),
  change_id    INT NOT NULL REFERENCES changes(id),
  reviewer_id  INT NOT NULL REFERENCES users(id),
  decision     TEXT NOT NULL CHECK (decision IN ('approved','rejected')),
  comment      TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- In-app alerts, created for each affected department when a change is approved.
CREATE TABLE alerts (
  id          SERIAL PRIMARY KEY,
  org_id      INT NOT NULL REFERENCES organizations(id),
  change_id   INT NOT NULL REFERENCES changes(id),
  department  TEXT NOT NULL,
  message     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_changes_org_status ON changes (org_id, status);
CREATE INDEX idx_alerts_org_dept ON alerts (org_id, department);
CREATE INDEX idx_versions_project ON document_versions (project_id);
