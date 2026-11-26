import test from 'node:test';
import assert from 'node:assert/strict';
import { accessConfigured, createSession, passwordMatches, requestFromSameOrigin, SESSION_SECONDS, validSession } from '../src/access.mjs';
import { storageMode } from '../src/runtime-config.mjs';

const fixture = { APP_PASSWORD: 'test-only-reviewer-password', SESSION_SECRET: 'test-only-signing-secret-with-more-than-32-characters' };
const now = Date.parse('2026-11-26T12:00:00Z');

test('reviewer access is fail-closed without both strong configuration values', () => {
  assert.equal(accessConfigured({}), false);
  assert.equal(accessConfigured({ ...fixture, APP_PASSWORD: '' }), false);
  assert.equal(accessConfigured({ ...fixture, SESSION_SECRET: 'short' }), false);
  assert.equal(passwordMatches('anything', {}), false);
  assert.equal(validSession('anything', {}), false);
});

test('signed reviewer sessions accept the correct password and reject tampering or expiry', () => {
  assert.equal(passwordMatches(fixture.APP_PASSWORD, fixture), true);
  assert.equal(passwordMatches('wrong', fixture), false);
  const session = createSession(fixture, now);
  assert.equal(validSession(session, fixture, now), true);
  assert.equal(validSession(session.replace(/^./, session[0] === 'A' ? 'B' : 'A'), fixture, now), false);
  assert.equal(validSession(session, fixture, now + SESSION_SECONDS * 1000), false);
  assert.equal(validSession(session, fixture, now - 1000), false);
});

test('rotating either secret revokes existing reviewer sessions', () => {
  const session = createSession(fixture, now);
  assert.equal(validSession(session, { ...fixture, APP_PASSWORD: 'a-different-reviewer-password' }, now), false);
  assert.equal(validSession(session, { ...fixture, SESSION_SECRET: 'a-different-session-secret-with-32-characters' }, now), false);
});

test('cross-origin browser writes are rejected', () => {
  assert.equal(requestFromSameOrigin(new Request('https://festival.example/api/tasks', { headers: { origin: 'https://festival.example' } })), true);
  assert.equal(requestFromSameOrigin(new Request('https://festival.example/api/tasks', { headers: { origin: 'https://other.example' } })), false);
  assert.equal(requestFromSameOrigin(new Request('https://festival.example/api/tasks', { headers: { 'sec-fetch-site': 'cross-site' } })), false);
});

test('the observed managed-preview loopback alias is accepted only in explicit local mode', () => {
  const headers = { origin: 'http://127.0.0.1:4173', host: '127.0.0.1:4173', 'x-forwarded-host': '127.0.0.1:4173', 'x-forwarded-proto': 'http', 'sec-fetch-site': 'same-origin' };
  const request = new Request('http://localhost:4173/api/auth/local-demo', { headers });
  const local = { NODE_ENV: 'development', CAMPUSFEST_LOCAL_PREVIEW: 'true' };
  assert.equal(requestFromSameOrigin(request, local), true);
  assert.equal(requestFromSameOrigin(request, { ...local, NODE_ENV: 'production' }), false);
  assert.equal(requestFromSameOrigin(request, { ...local, VERCEL: '1' }), false);
  assert.equal(requestFromSameOrigin(request, { ...local, DATABASE_URL: 'remote-test-placeholder' }), false);
  assert.equal(requestFromSameOrigin(new Request('http://localhost:4174/api/tasks', { headers }), local), false);
  assert.equal(requestFromSameOrigin(new Request('http://localhost:4173/api/tasks', { headers: { ...headers, 'sec-fetch-site': 'cross-site' } }), local), false);
});

test('Vercel accepts the matching public HTTPS origin without trusting arbitrary forwarded hosts elsewhere', () => {
  const headers = { origin: 'https://campusfest.example', host: 'campusfest.example', 'x-forwarded-host': 'campusfest.example', 'x-forwarded-proto': 'https', 'sec-fetch-site': 'same-origin' };
  const request = new Request('http://localhost:3000/api/tasks', { headers });
  const vercel = { VERCEL: '1', NODE_ENV: 'production' };
  assert.equal(requestFromSameOrigin(request, vercel), true);
  assert.equal(requestFromSameOrigin(request, { NODE_ENV: 'production' }), false);
  assert.equal(requestFromSameOrigin(new Request(request.url, { headers: { ...headers, origin: 'https://sibling.example', 'sec-fetch-site': 'same-site' } }), vercel), false);
  assert.equal(requestFromSameOrigin(new Request(request.url, { headers: { ...headers, 'x-forwarded-host': 'other.example' } }), vercel), false);
  assert.equal(requestFromSameOrigin(new Request(request.url, { headers: { ...headers, 'sec-fetch-site': 'cross-site' } }), vercel), false);
});

test('proxy origin checks reject malformed or multi-valued public hosts and opaque origins', () => {
  const env = { VERCEL: '1', NODE_ENV: 'production' };
  for (const host of ['campusfest.example,other.example', 'user@campusfest.example', 'campusfest.example/path', 'campusfest.example?query', 'campusfest.example:99999']) {
    const request = new Request('http://localhost:3000/api/tasks', { headers: { origin: 'https://campusfest.example', host, 'x-forwarded-host': host, 'x-forwarded-proto': 'https' } });
    assert.equal(requestFromSameOrigin(request, env), false, host);
  }
  assert.equal(requestFromSameOrigin(new Request('https://campusfest.example/api/tasks', { headers: { origin: 'null' } }), env), false);
});

test('local PostgreSQL preview cannot become a Vercel or production persistence fallback', () => {
  const local = { CAMPUSFEST_LOCAL_PREVIEW: 'true', NODE_ENV: 'development' };
  assert.equal(storageMode(local), 'local');
  assert.equal(storageMode({ ...local, VERCEL: '1' }), 'unconfigured');
  assert.equal(storageMode({ ...local, NODE_ENV: 'production' }), 'unconfigured');
  assert.equal(storageMode({ NODE_ENV: 'production' }), 'unconfigured');
  assert.equal(storageMode({ ...local, VERCEL: '1', DATABASE_URL: 'configured-test-placeholder' }), 'neon');
});
