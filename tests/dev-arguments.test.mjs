import test from 'node:test';
import assert from 'node:assert/strict';
import { nextDevArguments } from '../scripts/dev-arguments.mjs';

test('managed preview host and strictPort flags translate to supported Next.js arguments', () => {
  assert.deepEqual(nextDevArguments(['--host', '127.0.0.1', '--port', '4173', '--strictPort']), ['--hostname', '127.0.0.1', '--port', '4173']);
  assert.deepEqual(nextDevArguments(['--host=localhost', '--strictPort=true', '--turbopack']), ['--hostname=localhost', '--turbopack']);
  assert.deepEqual(nextDevArguments(['--hostname', '0.0.0.0', '--strictPort', 'false', '-p', '3000']), ['--hostname', '0.0.0.0', '-p', '3000']);
});
