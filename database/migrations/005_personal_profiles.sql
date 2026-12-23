\set ON_ERROR_STOP on
BEGIN;
ALTER TABLE users
 ADD COLUMN gender VARCHAR(6) CHECK (gender IN ('male','female')),
 ADD COLUMN bio VARCHAR(500),
 ADD COLUMN location VARCHAR(150),
 ADD COLUMN profile_photo TEXT CHECK (profile_photo IS NULL OR (length(profile_photo) <= 60023 AND profile_photo LIKE 'data:image/jpeg;base64,%'));
-- Old account records remain unchanged. Account email changes invalidate previous sessions.
COMMIT;
