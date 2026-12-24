\set ON_ERROR_STOP on
BEGIN;

ALTER TABLE users DROP CONSTRAINT users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('admin', 'client', 'engineer'));

-- The composite key prevents an engineer profile belonging to a non-engineer.
ALTER TABLE users ADD CONSTRAINT users_id_role_unique UNIQUE (id, role);

CREATE TABLE engineer_profiles (
    user_id INTEGER PRIMARY KEY,
    role VARCHAR(20) NOT NULL DEFAULT 'engineer' CHECK (role = 'engineer'),
    discipline VARCHAR(100) NOT NULL CHECK (discipline ~ '[^[:space:]]'),
    designation VARCHAR(100) CHECK (designation IS NULL OR designation ~ '[^[:space:]]'),
    specialization VARCHAR(150) CHECK (specialization IS NULL OR specialization ~ '[^[:space:]]'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT engineer_profiles_user_fk FOREIGN KEY (user_id, role)
        REFERENCES users (id, role) ON DELETE CASCADE
);

CREATE TRIGGER engineer_profiles_set_updated_at
    BEFORE UPDATE ON engineer_profiles
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;