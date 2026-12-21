import { AppError } from '../utils/http.js';
import { insertMessage, listMessages, findMessageById, setMessageRead, deleteMessage }
  from '../db/queries/messageQueries.js';

export function submitMessage(input) {
  return insertMessage(input);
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

export async function changeReadStatus(id, isRead) {
  const message = await setMessageRead(id, isRead);
  if (!message) throw new AppError(404, 'Message not found');
  return message;
}

export async function removeMessage(id) {
  const deleted = await deleteMessage(id);
  if (!deleted) throw new AppError(404, 'Message not found');
  return deleted;
}