import * as secretService from '../services/secretService.js';

export async function create(req, res) {
  const result = await secretService.createSecret(req.body ?? {});
  res.status(201).json(result);
}

export async function getStatus(req, res) {
  const result = await secretService.getSecretStatus(req.params.id);
  res.json(result);
}

export async function open(req, res) {
  const result = await secretService.openSecret(req.params.id);
  res.json(result);
}
