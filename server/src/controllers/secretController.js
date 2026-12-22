import * as secretService from '../services/secretService.js';

export async function create(req, res) {
  const result = await secretService.createSecret(req.body ?? {});
  res.status(201).json(result);
}