import { success } from '../utils/http.js';
import * as messages from '../services/messageService.js';

export async function createMessage(req, res) {
  return success(res, await messages.submitMessage(req.validated.body), 'Message submitted', 201);
}

export async function getAllMessages(req, res) {
  return success(res, await messages.getMessages(req.validated.query), 'Messages retrieved');
}

export async function getMessageById(req, res) {
  return success(res, await messages.getMessage(req.validated.params.id), 'Message retrieved');
}

export async function updateMessageRead(req, res) {
  return success(res, await messages.changeReadStatus(req.validated.params.id,
    req.validated.body.is_read, req.user.id), 'Message read status updated');
}

export async function deleteMessage(req, res) {
  return success(res, await messages.removeMessage(req.validated.params.id, req.user.id), 'Message deleted');
}