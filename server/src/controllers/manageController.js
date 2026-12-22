import * as manageService from '../services/manageService.js';

// The token comes in a header, not the address, so it stays out of access logs.
const readToken = (req) => (req.get('Authorization') ?? '').replace(/^Bearer /, '');

export async function getStatus(req, res) {
  const result = await manageService.getManagedSecret(readToken(req));
  res.json(result);
}

export async function cancel(req, res) {
  await manageService.cancelSecret(readToken(req));
  res.status(204).end();
}
