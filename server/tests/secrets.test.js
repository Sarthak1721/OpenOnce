import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { Secret } from '../src/models/Secret.js';

const TEST_DB = 'openonce_test';
const HOUR = 60 * 60 * 1000;
const BODY = { ciphertext: 'aGVsbG8', iv: 'abcdefghijklmn-_', expiresIn: 'hour' };

const secrets = () => mongoose.connection.collection('secrets');
const stored = (id) => secrets().findOne({ _id: id });
const create = (overrides = {}) => request(app).post('/api/secrets').send({ ...BODY, ...overrides });
const open = (id) => request(app).post(`/api/secrets/${id}/open`);
const manage = (method, token) =>
  request(app)[method]('/api/manage').set('Authorization', `Bearer ${token}`);
const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const sortedKeys = (obj) => Object.keys(obj).sort();

before(async () => {
  await mongoose.connect('mongodb://127.0.0.1:27017/openonce_test', { serverSelectionTimeoutMS: 2000 });
  assert.equal(mongoose.connection.name, TEST_DB);
});

beforeEach(() => secrets().deleteMany({}));

after(async () => {
  if (mongoose.connection.readyState === 1 && mongoose.connection.name === TEST_DB) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

test('create returns id, manage token and expiry, and stores only the token hash', async () => {
  const res = await create();
  assert.equal(res.status, 201);
  assert.deepEqual(sortedKeys(res.body), ['expiresAt', 'id', 'manageToken']);

  const drift = Math.abs(new Date(res.body.expiresAt) - (Date.now() + HOUR));
  assert.ok(drift < 5000, `expiresAt is ${drift}ms away from one hour`);

  const doc = await stored(res.body.id);
  assert.equal(doc.manageHash, sha256(res.body.manageToken));
  assert.ok(!JSON.stringify(doc).includes(res.body.manageToken), 'raw token was stored');
});

const INVALID = [
  ['ciphertext missing', { ciphertext: undefined }],
  ['ciphertext is a number', { ciphertext: 42 }],
  ['ciphertext has spaces', { ciphertext: 'has spaces!' }],
  ['ciphertext over 14000 chars', { ciphertext: 'a'.repeat(14_001) }],
  ['iv missing', { iv: undefined }],
  ['iv is 15 chars', { iv: BODY.iv.slice(1) }],
  ['iv is 16 chars with +', { iv: 'abcdefghijklmn+_' }],
  ['expiresIn missing', { expiresIn: undefined }],
  ['expiresIn is month', { expiresIn: 'month' }],
  ['expiresIn is constructor', { expiresIn: 'constructor' }],
  ['expiresIn is a list', { expiresIn: ['week'] }],
];

describe('invalid input -> 400 and nothing stored', () => {
  for (const [name, overrides] of INVALID) {
    test(name, async () => {
      const res = await create(overrides);
      assert.equal(res.status, 400);
      assert.equal(await secrets().countDocuments(), 0);
    });
  }
});

test('status endpoints never leak or consume the secret', async () => {
  const { body: { id, manageToken } } = await create();

  for (let i = 0; i < 2; i++) {
    const pub = await request(app).get(`/api/secrets/${id}`);
    assert.equal(pub.status, 200);
    assert.deepEqual(sortedKeys(pub.body), ['expiresAt', 'status']);
    assert.equal(pub.headers['cache-control'], 'no-store');

    const own = await manage('get', manageToken);
    assert.equal(own.status, 200);
    assert.deepEqual(sortedKeys(own.body), ['createdAt', 'expiresAt', 'openedAt', 'status']);
  }

  const res = await open(id);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { ciphertext: BODY.ciphertext, iv: BODY.iv });
});

test('a secret opens once, then is gone and erased', async () => {
  const { body: { id, manageToken } } = await create();

  const first = await open(id);
  assert.equal(first.status, 200);
  assert.deepEqual(first.body, { ciphertext: BODY.ciphertext, iv: BODY.iv });
  assert.equal((await open(id)).status, 410);

  const doc = await stored(id);
  assert.equal(doc.status, 'opened');
  assert.ok(!('ciphertext' in doc), 'ciphertext still stored');
  assert.ok(!('iv' in doc), 'iv still stored');
  assert.ok(doc.openedAt instanceof Date);

  assert.equal((await request(app).get(`/api/secrets/${id}`)).body.status, 'opened');
  const own = await manage('get', manageToken);
  assert.equal(own.body.status, 'opened');
  assert.equal(own.body.openedAt, doc.openedAt.toISOString());
  assert.equal((await manage('delete', manageToken)).status, 409);
});

test('20 simultaneous opens: exactly one succeeds', async () => {
  const { body: { id } } = await create();
  const results = await Promise.all(Array.from({ length: 20 }, () => open(id)));
  const codes = results.map((r) => r.status).sort((a, b) => a - b);
  assert.deepEqual(codes, [200, ...Array(19).fill(410)]);
});

test('open and cancel at the same moment: only one succeeds', async () => {
  const { body: { id, manageToken } } = await create();
  const [opened, cancelled] = await Promise.all([open(id), manage('delete', manageToken)]);
  const result = `open ${opened.status}, cancel ${cancelled.status}`;
  assert.ok(['open 200, cancel 409', 'open 410, cancel 204'].includes(result), result);
});

test('an expired secret is refused even before TTL deletes it', async () => {
  const { body: { id, manageToken } } = await create();
  await secrets().updateOne({ _id: id }, { $set: { expiresAt: new Date(Date.now() - 60_000) } });

  assert.equal((await request(app).get(`/api/secrets/${id}`)).status, 404);
  assert.equal((await open(id)).status, 404);
  assert.equal((await manage('get', manageToken)).status, 404);
  assert.equal((await manage('delete', manageToken)).status, 404);

  const doc = await stored(id);
  assert.ok(doc, 'document should still exist');
  assert.equal(doc.ciphertext, BODY.ciphertext);
});

test('cancel erases the secret; it cannot be opened or cancelled again', async () => {
  const { body: { id, manageToken } } = await create();
  const cancel = () => manage('delete', manageToken);

  assert.equal((await cancel()).status, 204);

  const doc = await stored(id);
  assert.equal(doc.status, 'cancelled');
  assert.ok(!('ciphertext' in doc), 'ciphertext still stored');
  assert.ok(!('iv' in doc), 'iv still stored');

  assert.equal((await request(app).get(`/api/secrets/${id}`)).body.status, 'cancelled');
  assert.equal((await manage('get', manageToken)).body.status, 'cancelled');
  assert.equal((await open(id)).status, 410);
  assert.equal((await cancel()).status, 409);
});

test('unknown ids, unknown tokens and a missing token -> 404', async () => {
  assert.equal((await request(app).get('/api/secrets/nope')).status, 404);
  assert.equal((await open('nope')).status, 404);
  assert.equal((await manage('get', 'nope')).status, 404);
  assert.equal((await manage('delete', 'nope')).status, 404);
  assert.equal((await request(app).get('/api/manage')).status, 404);
});

test('health shows that the database is connected', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { status: 'ok', database: 'connected' });
});

test('a request that is too large, not JSON or to an unknown address gets a clear message', async () => {
  const tooLarge = await create({ ciphertext: 'a'.repeat(21_000) });
  assert.equal(tooLarge.status, 413);
  assert.deepEqual(tooLarge.body, { message: 'The secret is too large' });

  const notJson = await request(app).post('/api/secrets').type('json').send('{broken');
  assert.equal(notJson.status, 400);
  assert.deepEqual(notJson.body, { message: 'The request is not valid JSON' });

  const unknown = await request(app).get('/api/nope');
  assert.equal(unknown.status, 404);
  assert.deepEqual(unknown.body, { message: 'This address does not exist' });
});

test('an unexpected error hides its details from the user', async (t) => {
  t.mock.method(console, 'error', () => {});
  t.mock.method(Secret, 'findOne', async () => {
    throw new Error('private database details');
  });

  const res = await request(app).get('/api/secrets/any');
  assert.equal(res.status, 500);
  assert.deepEqual(res.body, { message: 'Something went wrong on our side' });
});
