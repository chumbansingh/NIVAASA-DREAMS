import { success } from '../utils/http.js';
import * as activity from '../services/activityService.js';
export async function getActivity(req,res) {
  return success(res,await activity.getActivity(req.validated.query),'Activity retrieved');
}
export async function getNotifications(req,res) {
  return success(res,await activity.getNotifications(req.user.id,req.validated.query),'Notifications retrieved');
}
export async function updateNotification(req,res) {
  return success(res,await activity.updateNotification(req.user.id,req.validated.params.id,req.validated.body.is_read),'Notification updated');
}
export async function markAllRead(req,res) {
  return success(res,await activity.markAllRead(req.user.id),'Notifications marked read');
}