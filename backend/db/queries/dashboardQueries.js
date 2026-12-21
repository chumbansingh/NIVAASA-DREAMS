import pool from '../../config/db.js';

export async function getDashboardSnapshot(limit) {
  const { rows } = await pool.query(
    `WITH bounds AS (
       SELECT statement_timestamp() AS as_of,
         date_trunc('day', statement_timestamp() AT TIME ZONE 'Asia/Kathmandu') AS local_day
     ), recent_consultations AS (
       SELECT c.id, c.full_name, c.project_type, c.status,
         s.title AS service_title, c.created_at
       FROM consultations c LEFT JOIN services s ON s.id = c.service_id
       ORDER BY c.created_at DESC, c.id DESC LIMIT $1
     ), upcoming_appointments AS (
       SELECT a.id, a.consultation_id, c.full_name, a.starts_at, a.ends_at, a.status,
         s.title AS service_title, a.engineer_id, e.full_name AS engineer_name, a.assignment_status
       FROM appointments a JOIN consultations c ON c.id = a.consultation_id
       LEFT JOIN services s ON s.id = c.service_id LEFT JOIN users e ON e.id = a.engineer_id CROSS JOIN bounds b
       WHERE a.status IN ('scheduled', 'confirmed') AND a.assignment_status <> 'rejected' AND a.starts_at >= b.as_of
       ORDER BY a.starts_at ASC, a.id ASC LIMIT $1
     ), recent_messages AS (
       SELECT id, name, subject, is_read, created_at
       FROM messages ORDER BY created_at DESC, id DESC LIMIT $1
     )
     SELECT b.as_of,
       (SELECT jsonb_build_object(
         'total', count(*), 'active', count(*) FILTER (WHERE is_active),
         'inactive', count(*) FILTER (WHERE NOT is_active),
         'clients', count(*) FILTER (WHERE role = 'client'),
         'active_clients', count(*) FILTER (WHERE role = 'client' AND is_active),
         'admins', count(*) FILTER (WHERE role = 'admin'),
         'active_admins', count(*) FILTER (WHERE role = 'admin' AND is_active),
         'engineers', count(*) FILTER (WHERE role = 'engineer'),
         'active_engineers', count(*) FILTER (WHERE role = 'engineer' AND is_active)
       ) FROM users) AS users,
       (SELECT jsonb_build_object(
         'total', count(*), 'active', count(*) FILTER (WHERE is_active),
         'inactive', count(*) FILTER (WHERE NOT is_active)
       ) FROM services) AS services,
       (SELECT jsonb_build_object(
         'total', count(*), 'published', count(*) FILTER (WHERE is_published),
         'draft', count(*) FILTER (WHERE NOT is_published),
         'upcoming', count(*) FILTER (WHERE status = 'upcoming'),
         'ongoing', count(*) FILTER (WHERE status = 'ongoing'),
         'completed', count(*) FILTER (WHERE status = 'completed')
       ) FROM projects) AS projects,
       (SELECT jsonb_build_object(
         'total', count(*), 'pending', count(*) FILTER (WHERE status = 'pending'),
         'reviewed', count(*) FILTER (WHERE status = 'reviewed'),
         'completed', count(*) FILTER (WHERE status = 'completed'),
         'cancelled', count(*) FILTER (WHERE status = 'cancelled')
       ) FROM consultations) AS consultations,
       (SELECT jsonb_build_object(
         'total', count(*), 'scheduled', count(*) FILTER (WHERE status = 'scheduled'),
         'confirmed', count(*) FILTER (WHERE status = 'confirmed'),
         'completed', count(*) FILTER (WHERE status = 'completed'),
         'cancelled', count(*) FILTER (WHERE status = 'cancelled'),
         'awaiting_assignment', count(*) FILTER (WHERE status = 'scheduled' AND assignment_status IN ('unassigned','rejected')),
         'awaiting_engineer', count(*) FILTER (WHERE status = 'scheduled' AND assignment_status = 'pending'),
         'upcoming', count(*) FILTER (WHERE status IN ('scheduled', 'confirmed') AND assignment_status <> 'rejected' AND starts_at >= b.as_of),
         'today', count(*) FILTER (WHERE status <> 'cancelled' AND assignment_status <> 'rejected'
           AND starts_at >= (b.local_day AT TIME ZONE 'Asia/Kathmandu')
           AND starts_at < ((b.local_day + interval '1 day') AT TIME ZONE 'Asia/Kathmandu'))
       ) FROM appointments) AS appointments,
       (SELECT jsonb_build_object(
         'total', count(*), 'unread', count(*) FILTER (WHERE NOT is_read),
         'read', count(*) FILTER (WHERE is_read)
       ) FROM messages) AS messages,
       COALESCE((SELECT jsonb_agg(r ORDER BY r.created_at DESC, r.id DESC)
         FROM recent_consultations r), '[]'::jsonb) AS recent_consultations,
       COALESCE((SELECT jsonb_agg(a ORDER BY a.starts_at, a.id)
         FROM upcoming_appointments a), '[]'::jsonb) AS upcoming_appointments,
       COALESCE((SELECT jsonb_agg(m ORDER BY m.created_at DESC, m.id DESC)
         FROM recent_messages m), '[]'::jsonb) AS recent_messages
     FROM bounds b`,
    [limit],
  );
  return rows[0];
}