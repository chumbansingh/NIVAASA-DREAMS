import { getDashboardSnapshot } from '../db/queries/dashboardQueries.js';

const RECENT_LIMIT = 5;

export async function getDashboard() {
  const { as_of, recent_consultations, upcoming_appointments, recent_messages, ...summary } =
    await getDashboardSnapshot(RECENT_LIMIT);

  return {
    generated_at: as_of.toISOString(),
    timezone: 'Asia/Kathmandu',
    summary,
    recent_consultations: recent_consultations.map(item => ({
      ...item, created_at: new Date(item.created_at).toISOString(),
    })),
    upcoming_appointments: upcoming_appointments.map(item => ({
      ...item,
      starts_at: new Date(item.starts_at).toISOString(),
      ends_at: new Date(item.ends_at).toISOString(),
    })),
    recent_messages: recent_messages.map(item => ({
      ...item, created_at: new Date(item.created_at).toISOString(),
    })),
  };
}