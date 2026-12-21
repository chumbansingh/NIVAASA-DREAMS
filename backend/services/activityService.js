import * as queries from '../db/queries/activityQueries.js';
import { AppError } from '../utils/http.js';
const pagination = ({page,limit},total) => ({page,limit,total,total_pages:Math.ceil(total/limit)});
export async function getActivity(filters) {
  const {activities,total} = await queries.listActivity(filters);
  return {activities,pagination:pagination(filters,total)};
}
export async function getNotifications(userId,filters) {
  const {notifications,total,unread_count} = await queries.listNotifications(userId,filters);
  return {notifications,unread_count,pagination:pagination(filters,total)};
}
export async function updateNotification(userId,id,isRead) {
  const row = await queries.setNotificationRead(userId,id,isRead);
  if (!row) throw new AppError(404,'Notification not found');
  return row;
}
export async function markAllRead(userId) {
  return {updated:await queries.readAllNotifications(userId)};
}