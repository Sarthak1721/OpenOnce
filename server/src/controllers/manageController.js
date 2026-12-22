import * as manageService from '../services/manageService.js';

export async function getStatus(req, res) {
  const result = await manageService.getManagedSecret(req.params.token);
  res.json(result);
}

export async function cancel(req, res) {
  await manageService.cancelSecret(req.params.token);
  res.status(204).end();
}
