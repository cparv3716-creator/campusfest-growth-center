import { accessConfigured } from '../../../src/access.mjs';
import { getStore, storageMode } from '../../../lib/server/database';
import { env } from '../../../lib/server/runtime-env';
import { geminiSettings } from '../../../src/gemini-config.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const mode = storageMode();
  const checks = { databaseConfigured: mode !== 'unconfigured', databaseReady: false, accessConfigured: accessConfigured(process.env), aiConfigured: geminiSettings(env).enabled };
  if (checks.databaseConfigured) {
    try { checks.databaseReady = await (await getStore()).health(); } catch { /* Readiness never exposes connection strings or error payloads. */ }
  }
  const ready = checks.databaseReady && checks.accessConfigured;
  return Response.json({ status: ready ? 'ready' : 'setup_required', checks, storage: mode, analyst: checks.aiConfigured ? 'provider_configured_not_verified' : 'calculated_data', version: '1.0.0' }, { status: ready ? 200 : 503, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}
