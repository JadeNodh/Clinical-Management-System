// Passwords are kept as "rounds$salt$hash" (PBKDF2 with SHA-256), never as typed
const ROUNDS = 100000;
const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => Uint8Array.from(hex.match(/../g), (pair) => parseInt(pair, 16));

async function derive(password, salt, rounds) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return toHex(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, key, 256)));
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `${ROUNDS}$${toHex(salt)}$${await derive(password, salt, ROUNDS)}`;
}

export async function passwordMatches(password, saved) {
  const [rounds, salt, hash] = saved.split('$');
  return (await derive(password, fromHex(salt), Number(rounds))) === hash;
}
