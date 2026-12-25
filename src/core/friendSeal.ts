/**
 * What goes over the public relay is unreadable and unforgeable without the game code. Where to look and
 * the key both come from the code (and, for a friend who came by the link, the long secret in it).
 */

/** The code alone is short, so making a key from it is made slow. */
export const ROUNDS = 600_000;
/** A secret from a link is long and random, and needs no slowing. */
const LINK_ROUNDS = 1_000;

const enc = new TextEncoder();
const dec = new TextDecoder();

export interface Keys { toHost: string; toGuest: string; key: CryptoKey }

export async function makeKeys(code: string, secret?: string, rounds = ROUNDS): Promise<Keys> {
  const base = await crypto.subtle.importKey('raw', enc.encode(secret ? `${code}.${secret}` : code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('chess-coach-friend relay 1'), iterations: secret ? Math.min(rounds, LINK_ROUNDS) : rounds },
    base, 384));
  const topic = 'ccf/' + [...bits.subarray(32)].map((b) => b.toString(16).padStart(2, '0')).join('');
  const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return { toHost: `${topic}/h`, toGuest: `${topic}/g`, key };
}

/** The topic is bound in, so a message cannot be turned round or moved to another game. */
export async function seal(keys: Keys, topic: string, value: unknown): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const box = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(topic) }, keys.key, enc.encode(JSON.stringify(value)));
  const out = new Uint8Array(12 + box.byteLength);
  out.set(iv);
  out.set(new Uint8Array(box), 12);
  return out;
}

/** Null for anything not sealed with this key for this topic. */
export async function unseal(keys: Keys, topic: string, bytes: Uint8Array): Promise<unknown> {
  if (bytes.length < 28) return null;
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: enc.encode(topic) }, keys.key, bytes.slice(12));
    return JSON.parse(dec.decode(plain)) as unknown;
  } catch { return null; }
}
