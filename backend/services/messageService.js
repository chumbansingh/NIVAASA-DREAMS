import { withActivityTransaction } from '../db/queries/activityQueries.js';
import { AppError } from '../utils/http.js';
import { insertMessage, listMessages, findMessageById, setMessageRead, deleteMessage }
  from '../db/queries/messageQueries.js';

export function submitMessage(input) {
  return withActivityTransaction(null, db => insertMessage(input, db));
}

export async function getMessages({ page, limit, search, status }) {
  const { messages, total } = await listMessages({
    search,
    isRead: status === undefined ? null : status === 'read',
    limit,
    offset: (page - 1) * limit,
  });
  return { messages, pagination: { page, limit, total, total_pages: Math.ceil(total / limit) } };
}

export async function getMessage(id) {
  const message = await findMessageById(id);
  if (!message) throw new AppError(404, 'Message not found');
  return message;
}

export async function changeReadStatus(id, isRead, actorId) {
  const message = await withActivityTransaction(actorId, db => setMessageRead(id, isRead, db), 'admin');
  if (!message) throw new AppError(404, 'Message not found');
  return message;
}

export async function removeMessage(id, actorId) {
  const deleted = await withActivityTransaction(actorId, db => deleteMessage(id, db), 'admin');
  if (!deleted) throw new AppError(404, 'Message not found');
  return deleted;
}