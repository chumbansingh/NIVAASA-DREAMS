\set ON_ERROR_STOP on
BEGIN;
ALTER TABLE users
  ADD COLUMN credential_version INTEGER NOT NULL DEFAULT 0 CHECK (credential_version >= 0),
  ADD COLUMN password_change_required BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN temporary_password_expires_at TIMESTAMPTZ,
  ADD CONSTRAINT users_temporary_password_consistency CHECK
    (password_change_required = (temporary_password_expires_at IS NOT NULL));
-- Every password hash replacement revokes all older tokens, including maintenance resets.
CREATE FUNCTION nivaasa_rotate_credential_version() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.password_hash IS DISTINCT FROM OLD.password_hash THEN
    NEW.credential_version := OLD.credential_version + 1;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER users_rotate_credential_version BEFORE UPDATE OF password_hash ON users
  FOR EACH ROW EXECUTE FUNCTION nivaasa_rotate_credential_version();
COMMIT;
