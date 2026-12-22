import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decrypt, encrypt } from './crypto.js';

test('decrypting with the right key returns the original text', async () => {
  for (const text of ['hunter2', 'पासवर्ड 🔑\nsecond line', 'x'.repeat(10_240)]) {
    assert.equal(await decrypt(await encrypt(text)), text);
  }
});

test('the output fits the limits the server checks', async () => {
  const { ciphertext, iv } = await encrypt('x'.repeat(10_240));
  assert.match(ciphertext, /^[\w-]+$/);
  assert.ok(ciphertext.length <= 14_000);
  assert.match(iv, /^[\w-]{16}$/);
});

test('the same text never encrypts to the same result twice', async () => {
  const [first, second] = [await encrypt('hunter2'), await encrypt('hunter2')];
  assert.notEqual(first.ciphertext, second.ciphertext);
  assert.notEqual(first.key, second.key);
  assert.notEqual(first.iv, second.iv);
});

test('a wrong key or changed text is refused', async () => {
  const locked = await encrypt('hunter2');
  const { key: otherKey } = await encrypt('hunter2');
  const flipped = (locked.ciphertext[0] === 'A' ? 'B' : 'A') + locked.ciphertext.slice(1);

  await assert.rejects(decrypt({ ...locked, key: otherKey }));
  await assert.rejects(decrypt({ ...locked, ciphertext: flipped }));
});
