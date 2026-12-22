import { Secret } from '../models/Secret.js';
import { HttpError } from '../utils/HttpError.js';
import { hashToken } from '../utils/tokens.js';

export async function getManagedSecret(token) {
  const secret = await Secret.findOne({
    manageHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!secret) throw new HttpError(404, 'This link has expired or does not exist');

  const { status, createdAt, openedAt, expiresAt } = secret;
  return { status, createdAt, openedAt, expiresAt };
}

export async function cancelSecret(token) {
  const secret = await Secret.findOneAndUpdate(
    { manageHash: hashToken(token), status: 'waiting', expiresAt: { $gt: new Date() } },
    { $set: { status: 'cancelled' }, $unset: { ciphertext: 1, iv: 1 } },
  );
  if (secret) return;

  await getManagedSecret(token);
  throw new HttpError(409, 'Only a secret that is still waiting can be cancelled');
}
