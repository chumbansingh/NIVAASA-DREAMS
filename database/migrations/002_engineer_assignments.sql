\set ON_ERROR_STOP on
BEGIN;
ALTER TABLE appointments ADD COLUMN engineer_id INTEGER REFERENCES engineer_profiles(user_id) ON DELETE RESTRICT;
ALTER TABLE appointments ADD COLUMN assignment_status VARCHAR(20) NOT NULL DEFAULT 'unassigned';
ALTER TABLE appointments ADD CONSTRAINT appointments_assignment_valid CHECK (
 (assignment_status IN ('unassigned','rejected') AND engineer_id IS NULL)
 OR (assignment_status IN ('pending','accepted') AND engineer_id IS NOT NULL)
);
ALTER TABLE appointments ADD CONSTRAINT appointments_assignment_lifecycle CHECK (
 (assignment_status <> 'pending' OR status IN ('scheduled','cancelled'))
 AND (assignment_status <> 'accepted' OR status IN ('confirmed','completed','cancelled'))
 AND (assignment_status <> 'rejected' OR status IN ('scheduled','cancelled'))
);
-- A singleton integer range represents an engineer's calendar; zero is the legacy shared lane.
-- Native range GiST operators avoid requiring the btree_gist extension.
ALTER TABLE appointments DROP CONSTRAINT appointments_no_overlap;
ALTER TABLE appointments ADD CONSTRAINT appointments_no_overlap EXCLUDE USING GIST (
 INT8RANGE(COALESCE(engineer_id, 0)::bigint, COALESCE(engineer_id, 0)::bigint + 1, '[)') WITH &&,
 TSTZRANGE(starts_at, ends_at, '[)') WITH &&
) WHERE (status IN ('scheduled','confirmed') AND assignment_status <> 'rejected');
CREATE INDEX appointments_engineer_idx ON appointments (engineer_id, starts_at, id) WHERE engineer_id IS NOT NULL;
CREATE TABLE appointment_assignments (
 id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 appointment_id INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
 engineer_id INTEGER NOT NULL REFERENCES engineer_profiles(user_id) ON DELETE RESTRICT,
 assigned_by INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 starts_at TIMESTAMPTZ NOT NULL,
 ends_at TIMESTAMPTZ NOT NULL CHECK (ends_at > starts_at),
 decision VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (decision IN ('pending','accepted','rejected')),
 decision_by INTEGER REFERENCES users(id) ON DELETE RESTRICT,
 decided_at TIMESTAMPTZ,
 rejection_reason TEXT CHECK (CHAR_LENGTH(rejection_reason) <= 1000),
 assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 ended_at TIMESTAMPTZ,
 CONSTRAINT assignment_decision_valid CHECK (
 (decision = 'pending' AND decision_by IS NULL AND decided_at IS NULL AND rejection_reason IS NULL)
 OR (decision = 'accepted' AND decision_by IS NOT NULL AND decided_at IS NOT NULL AND rejection_reason IS NULL)
 OR (decision = 'rejected' AND decision_by IS NOT NULL AND decided_at IS NOT NULL AND ended_at IS NOT NULL
     AND rejection_reason IS NOT NULL AND rejection_reason ~ '[^[:space:]]')
 )
);
CREATE UNIQUE INDEX appointment_assignments_one_open ON appointment_assignments(appointment_id) WHERE ended_at IS NULL;
CREATE INDEX appointment_assignments_history_idx ON appointment_assignments(appointment_id, id DESC);
CREATE INDEX appointment_assignments_engineer_history_idx ON appointment_assignments(engineer_id, id DESC);
COMMIT;