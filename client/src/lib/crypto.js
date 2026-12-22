// Everything here runs in the browser. The key never goes to the server.

const toBase64Url = (buffer) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

const fromBase64Url = (text) =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

export async function encrypt(text) {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(text),
  );

  return {
    ciphertext: toBase64Url(ciphertext),
    iv: toBase64Url(iv),
    key: toBase64Url(await crypto.subtle.exportKey('raw', key)),
  };
}

export async function decrypt({ ciphertext, iv, key }) {
  const cryptoKey = await crypto.subtle.importKey('raw', fromBase64Url(key), 'AES-GCM', false, [
    'decrypt',
  ]);
  const text = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64Url(iv) },
    cryptoKey,
    fromBase64Url(ciphertext),
  );

  return new TextDecoder().decode(text);
}
