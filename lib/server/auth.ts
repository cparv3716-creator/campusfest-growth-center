import 'server-only';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, validSession } from '../../src/access.mjs';

export async function requireAccess() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!validSession(token, process.env)) throw Object.assign(new Error('Sign in to access this workspace.'), { status: 401 });
}
