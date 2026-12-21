import pool from '../../config/db.js';
import { withConsultationTransaction, lockActiveUser } from './consultationQueries.js';
import { AppError } from '../../utils/http.js';

// Transaction-local context: never leaks to another request using the pool.
export async function setActivityActor(db, actor) {
  await db.query("SELECT set_config('nivaasa.audit_enabled','on',true), set_config('nivaasa.actor_id',$1,true), set_config('nivaasa.actor_role',$2,true)",
    [actor ? String(actor.id) : '', actor?.role ?? 'guest']);
}

export function withActivityTransaction(actorId, work, requiredRole) {
  return withConsultationTransaction(async db => {
    const actor = actorId == null ? null : await lockActiveUser(actorId, db);
    if (actorId != null && !actor) throw new AppError(401, 'Invalid or expired session');
    if (requiredRole && actor?.role !== requiredRole) throw new AppError(403, 'Insufficient permissions');
    await setActivityActor(db, actor);
    return work(db);
  });
}

export async function recordLogin(user) {
  await pool.query(`INSERT INTO activity_logs(actor_id,actor_role,action,entity_type,entity_id)
    VALUES ($1,$2,'login','users',$1)`, [user.id,user.role]);
}

export async function listActivity({ page, limit, actor_id, entity_type, entity_id, action }) {
  const { rows:[row] } = await pool.query(`WITH filtered AS (
    SELECT id, actor_id, actor_role, action, entity_type, entity_id, changed_fields, previous_state, current_state, created_at
    FROM activity_logs WHERE ($1::integer IS NULL OR actor_id=$1)
      AND ($2::text IS NULL OR entity_type=$2) AND ($3::integer IS NULL OR entity_id=$3)
      AND ($4::text IS NULL OR action=$4)
  ), page_rows AS (SELECT * FROM filtered ORDER BY id DESC LIMIT $5 OFFSET $6)
  SELECT (SELECT count(*)::integer FROM filtered) AS total,
    COALESCE((SELECT jsonb_agg(page_rows ORDER BY id DESC) FROM page_rows),'[]'::jsonb) AS activities`,
    [actor_id ?? null,entity_type ?? null,entity_id ?? null,action ?? null,limit,(page-1)*limit]);
  return row;
}

export async function listNotifications(userId, { page,limit,status }) {
  const { rows:[row] } = await pool.query(`WITH mine AS (
    SELECT id,event,entity_type,entity_id,title,message,read_at,created_at FROM notifications WHERE user_id=$1
  ), filtered AS (SELECT * FROM mine WHERE ($2::boolean IS NULL OR (read_at IS NOT NULL)=$2)),
  page_rows AS (SELECT * FROM filtered ORDER BY id DESC LIMIT $3 OFFSET $4)
  SELECT (SELECT count(*)::integer FROM filtered) AS total,
    (SELECT count(*)::integer FROM mine WHERE read_at IS NULL) AS unread_count,
    COALESCE((SELECT jsonb_agg(page_rows ORDER BY id DESC) FROM page_rows),'[]'::jsonb) AS notifications`,
    [userId,status===undefined?null:status==='read',limit,(page-1)*limit]);
  return row;
}

export async function setNotificationRead(userId,id,isRead) {
  const {rows} = await pool.query(`UPDATE notifications SET read_at=CASE WHEN $3::boolean THEN COALESCE(read_at,NOW()) ELSE NULL END
    WHERE user_id=$1 AND id=$2 RETURNING id,event,entity_type,entity_id,title,message,read_at,created_at`, [userId,id,isRead]);
  return rows[0] ?? null;
}

export async function readAllNotifications(userId) {
  const {rowCount} = await pool.query('UPDATE notifications SET read_at=NOW() WHERE user_id=$1 AND read_at IS NULL',[userId]);
  return rowCount;
}