import * as engineers from '../services/engineerService.js';
import { success } from '../utils/http.js';

export async function createEngineer(req, res) {
  const engineer = await engineers.createEngineer(req.user.id, req.validated.body);
  return success(res, { engineer }, 'Engineer account created', 201);
}

export async function listEngineers(req, res) {
  return success(res, await engineers.getEngineers(req.validated.query), 'Engineers retrieved');
}

export async function getOwnEngineer(req, res) {
  return success(res, { engineer: await engineers.getEngineer(req.user.id, true) }, 'Engineer profile retrieved');
}

export async function getEngineer(req, res) {
  return success(res, { engineer: await engineers.getEngineer(req.validated.params.id) }, 'Engineer profile retrieved');
}

export async function updateEngineer(req, res) {
  const engineer = await engineers.editEngineer(req.user.id, req.validated.params.id, req.validated.body);
  return success(res, { engineer }, 'Engineer profile updated');
}
