
\set ON_ERROR_STOP on
\getenv admin_email NIVAASA_ADMIN_EMAIL
\getenv admin_hash NIVAASA_ADMIN_HASH

BEGIN;
LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE;

INSERT INTO users (full_name, email, password_hash, role)
SELECT 'Nivaasa Administrator', LOWER(BTRIM(:'admin_email')),
       :'admin_hash', 'admin'
WHERE NOT EXISTS (
    SELECT 1 FROM users WHERE role = 'admin'
);

COMMIT;
