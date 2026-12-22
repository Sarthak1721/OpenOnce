import { Secret } from '../models/Secret.js';
import { HttpError } from '../utils/HttpError.js';
import { hashToken, randomToken } from '../utils/tokens.js';

const HOUR = 60 * 60 * 1000;
const LIFETIMES = { hour: HOUR, day: 24 * HOUR, week: 7 * 24 * HOUR };
const MAX_CIPHERTEXT = 14_000;

export async function createSecret({ ciphertext, iv, expiresIn }) {
  if (typeof ciphertext !== 'string' || !/^[\w-]+$/.test(ciphertext)) {
    throw new HttpError(400, 'The encrypted text is missing or invalid');
  }
  if (ciphertext.length > MAX_CIPHERTEXT) {
    throw new HttpError(400, 'The secret is too long');
  }
  if (typeof iv !== 'string' || !/^[\w-]{16}$/.test(iv)) {
    throw new HttpError(400, 'The iv is missing or invalid');
  }
  if (!Object.hasOwn(LIFETIMES, expiresIn)) {
    throw new HttpError(400, 'Expiry must be hour, day or week');
  }

  const manageToken = randomToken();
  const secret = await Secret.create({
    _id: randomToken(),
    ciphertext,
    iv,
    manageHash: hashToken(manageToken),
    expiresAt: new Date(Date.now() + LIFETIMES[expiresIn]),
  });

  return { id: secret._id, manageToken, expiresAt: secret.expiresAt };
}