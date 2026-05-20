/**
 * SHA-256 helper used by both validation (runtime, in-browser) and tests.
 *
 * Browsers and modern Node ship `crypto.subtle.digest`. happy-dom (our test
 * env) exposes the same API. We deliberately avoid pulling in a JS-only
 * polyfill - if the runtime has no Web Crypto, that's a hard error, not
 * something we paper over.
 */

function getSubtle(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error(
      'Web Crypto (crypto.subtle) is not available in this environment.',
    );
  }
  return subtle;
}

function bytesToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

/** Returns the lowercase hex SHA-256 of the given UTF-8 string. */
export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await getSubtle().digest('SHA-256', data);
  return bytesToHex(digest);
}
