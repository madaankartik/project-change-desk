-- Per-user read state for in-app alerts.
CREATE TABLE alert_reads (
  alert_id  INT NOT NULL REFERENCES alerts(id),
  user_id   INT NOT NULL REFERENCES users(id),
  read_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (alert_id, user_id)
);
CREATE INDEX idx_comparisons_project ON comparisons (project_id);
