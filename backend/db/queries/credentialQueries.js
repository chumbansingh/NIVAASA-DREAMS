import pool from '../../config/db.js';

export async function findCredential(id, db = pool, forUpdate = false) {
  const { rows } = await db.query(`SELECT id, role, is_active, password_hash,
    credential_version, password_change_required,
    COALESCE(temporary_password_expires_at > statement_timestamp(), TRUE) AS credential_valid
    FROM users WHERE id = $1${forUpdate ? ' FOR UPDATE' : ''}`, [id]);
  return rows[0] ?? null;
}

// Compare-and-swap prevents concurrent changes from overwriting each other.
export async function replacePassword(id, version, hash, db) {
  const { rowCount } = await db.query(`UPDATE users SET password_hash = $3,
    password_change_required = FALSE, temporary_password_expires_at = NULL
    WHERE id = $1 AND credential_version = $2 AND is_active
      AND COALESCE(temporary_password_expires_at > statement_timestamp(), TRUE)`, [id, version, hash]);
  return rowCount === 1;
}

export async function issueTemporaryPassword(id, hash, db) {
  const { rows } = await db.query(`UPDATE users SET password_hash = $2,
    password_change_required = TRUE,
    temporary_password_expires_at = statement_timestamp() + interval '24 hours'
    WHERE id = $1 AND is_active AND role IN ('client', 'engineer')
    RETURNING temporary_password_expires_at AS expires_at`, [id, hash]);
  return rows[0] ?? null;
}

export async function revokeCredentialVersion(id, version, db) {
  await db.query(`UPDATE users SET credential_version = credential_version + 1
    WHERE id = $1 AND credential_version = $2 AND is_active`, [id, version]);
}
