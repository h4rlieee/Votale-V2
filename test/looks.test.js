import test from 'node:test';
import assert from 'node:assert/strict';
import { decode, encode, randomLook } from '../public/party/looks.js';

test('looks survive being stored and read back', () => {
  for (let i = 0; i < 50; i++) {
    const look = randomLook();
    assert.deepEqual(decode(encode(look)), look);
  }
});

test('anything that is not a real look is refused', () => {
  for (const bad of ['', '9-0-0-0-0', '0-0-0-0', '0-0-0-0-0-0', 'a-0-0-0-0', '<b>', null, 5, {}]) assert.equal(decode(bad), null);
});
