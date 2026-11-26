import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { nextDevArguments } from './dev-arguments.mjs';

if (process.env.VERCEL) throw new Error('Local preview is unavailable on Vercel. Configure Neon persistence instead.');
const env = {
  ...process.env,
  CAMPUSFEST_LOCAL_PREVIEW: 'true',
  LOCAL_DATABASE_PATH: process.env.LOCAL_DATABASE_PATH || '.local/campusfest',
  APP_PASSWORD: process.env.APP_PASSWORD || 'campusfest-local-only',
  SESSION_SECRET: process.env.SESSION_SECRET || randomBytes(48).toString('base64url'),
};
// Local QA is deliberately disconnected from model and remote database services.
// Empty inherited values also prevent Next's dotenv loader from reintroducing
// a provider key or remote connection from a developer's private .env.local.
env.GEMINI_API_KEY = '';
env.DATABASE_URL = '';
console.log('Local PostgreSQL preview. Use the local-only password documented in README unless you supplied APP_PASSWORD.');
const args = nextDevArguments(process.argv.slice(2));
const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', ...(args.length ? args : ['--hostname', '127.0.0.1'])], { env, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', code => process.exit(code ?? 1));
