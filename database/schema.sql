
\set ON_ERROR_STOP on
BEGIN;

CREATE TABLE users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL CHECK (full_name ~ '[^[:space:]]'),
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(20) NOT NULL DEFAULT 'client'
        CHECK (role IN ('admin', 'client')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT users_email_valid CHECK (
        email = LOWER(BTRIM(email))
        AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    ),
    CONSTRAINT users_password_hash_valid CHECK (
        password_hash ~ '^\$2[ab]\$(0[4-9]|[12][0-9]|3[01])\$[./A-Za-z0-9]{53}$'
    )
);

CREATE TABLE services (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(150) NOT NULL CHECK (title ~ '[^[:space:]]'),
    description TEXT CHECK (CHAR_LENGTH(description) <= 10000),
    icon VARCHAR(100),
    image_url VARCHAR(2048),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE projects (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(150) NOT NULL CHECK (title ~ '[^[:space:]]'),
    description TEXT CHECK (CHAR_LENGTH(description) <= 20000),
    location VARCHAR(150),
    category VARCHAR(100),
    status VARCHAR(20) NOT NULL DEFAULT 'ongoing'
        CHECK (status IN ('upcoming', 'ongoing', 'completed')),
    client_name VARCHAR(100),
    start_date DATE,
    completion_date DATE,
    cover_image VARCHAR(2048),
    images TEXT[] NOT NULL DEFAULT '{}'
        CHECK (CARDINALITY(images) <= 20),
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT projects_dates_valid CHECK (
        completion_date IS NULL OR start_date IS NULL
        OR completion_date >= start_date
    )
);

CREATE TABLE consultations (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    service_id INTEGER REFERENCES services(id) ON DELETE RESTRICT,
    full_name VARCHAR(100) NOT NULL CHECK (full_name ~ '[^[:space:]]'),
    email VARCHAR(150) NOT NULL CHECK (
        email = LOWER(BTRIM(email))
        AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    ),
    phone VARCHAR(20),
    project_type VARCHAR(100),
    location VARCHAR(150),
    budget_range VARCHAR(100),
    preferred_date DATE,
    message TEXT CHECK (CHAR_LENGTH(message) <= 5000),
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'reviewed', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE appointments (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    consultation_id INTEGER NOT NULL
        REFERENCES consultations(id) ON DELETE RESTRICT,
    starts_at TIMESTAMPTZ NOT NULL,
    ends_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled')),
    notes TEXT CHECK (CHAR_LENGTH(notes) <= 5000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT appointments_times_valid CHECK (ends_at > starts_at),
    CONSTRAINT appointments_no_overlap EXCLUDE USING GIST (
        TSTZRANGE(starts_at, ends_at, '[)') WITH &&
    ) WHERE (status IN ('scheduled', 'confirmed'))
);

CREATE TABLE messages (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL CHECK (name ~ '[^[:space:]]'),
    email VARCHAR(150) NOT NULL CHECK (
        email = LOWER(BTRIM(email))
        AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    ),
    phone VARCHAR(20),
    subject VARCHAR(150),
    message TEXT NOT NULL CHECK (
        message ~ '[^[:space:]]' AND CHAR_LENGTH(message) <= 5000
    ),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_created_at
    ON users (created_at DESC, id DESC);

CREATE INDEX idx_services_active
    ON services (id) WHERE is_active;

CREATE INDEX idx_projects_public
    ON projects (created_at DESC, id DESC)
    WHERE is_published;

CREATE INDEX idx_projects_public_category
    ON projects (category, status)
    WHERE is_published;

CREATE INDEX idx_consultations_user
    ON consultations (user_id, created_at DESC);

CREATE INDEX idx_consultations_service
    ON consultations (service_id);

CREATE INDEX idx_consultations_status
    ON consultations (status, created_at DESC);

CREATE INDEX idx_appointments_consultation
    ON appointments (consultation_id);

CREATE INDEX idx_appointments_starts_at
    ON appointments (starts_at);

CREATE INDEX idx_messages_created_at
    ON messages (created_at DESC, id DESC);

CREATE INDEX idx_messages_unread
    ON messages (created_at DESC) WHERE NOT is_read;

CREATE FUNCTION set_updated_at() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = statement_timestamp();
    RETURN NEW;
END;
$$;

CREATE TRIGGER users_set_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER services_set_updated_at BEFORE UPDATE ON services
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER projects_set_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER consultations_set_updated_at BEFORE UPDATE ON consultations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER appointments_set_updated_at BEFORE UPDATE ON appointments
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER messages_set_updated_at BEFORE UPDATE ON messages
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
