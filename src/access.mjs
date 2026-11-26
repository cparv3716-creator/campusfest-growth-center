import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { storageMode } from './runtime-config.mjs';

export const SESSION_COOKIE = 'campusfest_session';
export const SESSION_SECONDS = 12 * 60 * 60;

export function accessConfigured(env) {
  return typeof env.APP_PASSWORD === 'string' && env.APP_PASSWORD.length >= 12 && typeof env.SESSION_SECRET === 'string' && env.SESSION_SECRET.length >= 32;
}

export function passwordMatches(value, env) {
  if (!accessConfigured(env) || typeof value !== 'string' || value.length > 1024) return false;
  return timingSafeEqual(createHash('sha256').update(value).digest(), createHash('sha256').update(env.APP_PASSWORD).digest());
}

function signature(payload, env) {
  // Rotating either access secret invalidates all previously signed sessions.
  const key = createHmac('sha256', env.SESSION_SECRET).update(env.APP_PASSWORD).digest();
  return createHmac('sha256', key).update(payload).digest('base64url');
}

export function createSession(env, now = Date.now()) {
  if (!accessConfigured(env)) throw new Error('Workspace access is not configured.');
  const issued = Math.floor(now / 1000);
  const payload = Buffer.from(JSON.stringify({ v: 1, iat: issued, exp: issued + SESSION_SECONDS, nonce: randomUUID() })).toString('base64url');
  return `${payload}.${signature(payload, env)}`;
}

export function validSession(token, env, now = Date.now()) {
  if (!accessConfigured(env) || typeof token !== 'string' || token.length > 1024) return false;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts.every(part => /^[A-Za-z0-9_-]+$/.test(part))) return false;
  const [payload, supplied] = parts;
  const expected = signature(payload, env);
  if (supplied.length !== expected.length || !timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))) return false;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    const seconds = Math.floor(now / 1000);
    return claims.v === 1 && Number.isInteger(claims.iat) && Number.isInteger(claims.exp) && claims.iat <= seconds && claims.exp > seconds && claims.exp - claims.iat === SESSION_SECONDS;
  } catch { return false; }
}

export function requestFromSameOrigin(request, env = process.env) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const target = new URL(request.url);
  let source;
  try { source = new URL(origin); } catch { return false; }
  if (!['http:', 'https:'].includes(source.protocol) || source.origin !== origin) return false;
  if (source.origin === target.origin) return true;

  // Next constructs request.url from its listening hostname. Compare an external
  // origin only against a validated, single public host from trusted hosting.
  const host = request.headers.get('host');
  const forwardedHost = request.headers.get('x-forwarded-host');
  const protocol = request.headers.get('x-forwarded-proto');
  if (!host || host !== forwardedHost || /[\s,@/\\?#]/.test(host) || !['http', 'https'].includes(protocol)) return false;
  let publicUrl;
  try { publicUrl = new URL(`${protocol}://${host}`); } catch { return false; }
  if (publicUrl.host !== host || source.origin !== publicUrl.origin) return false;

  const loopback = new Set(['localhost', '127.0.0.1', '[::1]']);
  if (env.VERCEL === '1') {
    // Vercel documents Host and X-Forwarded-Host as the same public domain.
    // Do not treat a loopback preview origin as a hosted production origin.
    return !loopback.has(publicUrl.hostname);
  }
  // Observed managed preview: Origin/Host=127.0.0.1:4173 while Next's URL uses
  // localhost:4173. Permit only this loopback-host alias, at the same port and
  // protocol, in the explicitly guarded local PostgreSQL preview.
  return storageMode(env) === 'local' && loopback.has(source.hostname) && loopback.has(target.hostname)
    && source.port === target.port && source.protocol === target.protocol;
}

export function requestBucket(request, secret) {
  const address = request.headers.get('x-vercel-forwarded-for') || request.headers.get('x-forwarded-for') || 'local';
  return createHmac('sha256', secret).update(address.split(',')[0].trim()).digest('hex');
}
