import { randomBytes, randomInt } from 'node:crypto';

// No 0/O or 1/I/L: these get read aloud and typed at the door.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const code = (n) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
export const secret = () => randomBytes(18).toString('base64url');
