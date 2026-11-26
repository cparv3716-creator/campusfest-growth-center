import 'server-only';
import { neon } from '@neondatabase/serverless';
import { createWorkspaceStore } from '../../src/persistence.mjs';
import { storageMode as detectStorageMode } from '../../src/runtime-config.mjs';

type Store = ReturnType<typeof createWorkspaceStore>;
const cache = globalThis as typeof globalThis & { __campusfestStore?: Promise<Store> };

export function storageMode(): 'neon' | 'local' | 'unconfigured' {
  return detectStorageMode(process.env);
}

export async function getStore(): Promise<Store> {
  if (!cache.__campusfestStore) {
    cache.__campusfestStore = (async () => {
      const mode = storageMode();
      if (mode === 'neon') {
        const sql = neon(process.env.DATABASE_URL!);
        return createWorkspaceStore((text: string, values: any[]) => sql.query(text, values, { fetchOptions: { cache: 'no-store', signal: AbortSignal.timeout(12000) } }), { workspaceId: process.env.WORKSPACE_ID || 'festival' });
      }
      if (mode === 'local') {
        const { PGlite } = await import('@electric-sql/pglite');
        const { mkdir } = await import('node:fs/promises');
        const { dirname, resolve } = await import('node:path');
        const directory = resolve(/* turbopackIgnore: true */ process.env.LOCAL_DATABASE_PATH || '.local/campusfest');
        // PGlite creates its database directory but does not create missing parents.
        // This filesystem write is reachable only in the guarded local QA adapter.
        await mkdir(dirname(directory), { recursive: true });
        const db = new PGlite(directory);
        await db.waitReady;
        return createWorkspaceStore(async (text: string, values: any[]) => (await db.query(text, values)).rows, { workspaceId: process.env.WORKSPACE_ID || 'festival' });
      }
      throw Object.assign(new Error('Persistent storage is not configured. The workspace owner must connect the database.'), { status: 503 });
    })().catch(error => { cache.__campusfestStore = undefined; throw error; });
  }
  return cache.__campusfestStore;
}
