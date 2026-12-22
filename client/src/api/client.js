async function request(path, options) {
  let response;
  try {
    response = await fetch(`/api${path}`, options);
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  if (response.status === 204) return null;

  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) {
    const error = new Error(body?.message ?? 'The server is not responding. Try again in a minute.');
    error.status = response.status;
    throw error;
  }
  return body;
}

const secretPath = (id) => `/secrets/${encodeURIComponent(id)}`;
const withToken = (token) => ({ headers: { Authorization: `Bearer ${token}` } });

export const createSecret = (secret) =>
  request('/secrets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(secret),
  });

export const getSecretStatus = (id) => request(secretPath(id));
export const openSecret = (id) => request(`${secretPath(id)}/open`, { method: 'POST' });
export const getManagedSecret = (token) => request('/manage', withToken(token));
export const cancelSecret = (token) =>
  request('/manage', { method: 'DELETE', ...withToken(token) });
