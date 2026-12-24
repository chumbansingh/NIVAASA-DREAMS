import {
  getOwnProfile, editOwnProfile, editOwnEmail, getUsers, getUser, changeUserStatus,
} from '../services/userService.js';
import { sessionCookieName, sessionCookieOptions } from '../middleware/authMiddleware.js';
import { success } from '../utils/http.js';

export async function getProfile(req, res) {
  const user = await getOwnProfile(req.user.id);
  return success(res, { user }, 'Profile retrieved');
}

export async function updateProfile(req, res) {
  const user = await editOwnProfile(req.user.id, req.validated.body, req.credentialVersion);
  return success(res, { user }, 'Profile updated');
}

export async function listUsers(req, res) {
  const data = await getUsers(req.validated.query);
  return success(res, data, 'Users retrieved');
}

export async function getUserById(req, res) {
  const user = await getUser(req.validated.params.id);
  return success(res, { user }, 'User retrieved');
}

export async function updateUserStatus(req, res) {
  const user = await changeUserStatus(
    req.user.id, req.validated.params.id, req.validated.body.is_active,
  );
  return success(res, { user }, 'Account status updated');
}

export async function updateEmail(req, res) {
  await editOwnEmail(req.user.id, req.credentialVersion, req.validated.body);
  res.clearCookie(sessionCookieName, sessionCookieOptions);
  return success(res, null, 'Email changed. Sign in again using your new address.');
}
