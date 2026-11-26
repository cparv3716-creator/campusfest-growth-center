import { randomUUID } from 'node:crypto';

/** SQL shared by Neon production and the isolated, local PostgreSQL tests. */
export const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS workspace_state (
    id text PRIMARY KEY,
    value jsonb NOT NULL,
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    updated_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS audit_events (
    id uuid PRIMARY KEY,
    workspace_id text NOT NULL REFERENCES workspace_state(id),
    action text NOT NULL,
    entity_id text NOT NULL,
    detail jsonb NOT NULL,
    occurred_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS request_limits (
    bucket text PRIMARY KEY,
    attempts integer NOT NULL CHECK (attempts > 0),
    expires_at timestamptz NOT NULL
  )`,
];

const stamp = value => new Date(value).toISOString();
const conflict = () => Object.assign(new Error('The workspace changed in another tab. Refresh and try again.'), { status: 409 });

/**
 * query(text, values) must return PostgreSQL rows. All values are parameters.
 * A single UPDATE/INSERT CTE commits the edit and audit event atomically.
 */
export function createWorkspaceStore(query, { workspaceId = 'festival', maxBytes = 1_500_000 } = {}) {
  let initialization;
  async function initialize() {
    if (!initialization) initialization = (async () => {
      for (const sql of schemaStatements) await query(sql, []);
    })().catch(error => { initialization = undefined; throw error; });
    await initialization;
  }

  return {
    initialize,
    async health() {
      await initialize();
      await query('SELECT 1 AS ready', []);
      return true;
    },
    async load(initialState) {
      await initialize();
      await query(
        'INSERT INTO workspace_state (id, value, revision, updated_at) VALUES ($1, $2::jsonb, 1, $3::timestamptz) ON CONFLICT (id) DO NOTHING',
        [workspaceId, JSON.stringify(initialState), new Date().toISOString()],
      );
      const [record] = await query('SELECT value, revision, updated_at FROM workspace_state WHERE id = $1', [workspaceId]);
      if (!record) throw new Error('The workspace could not be initialized.');
      return { state: typeof record.value === 'string' ? JSON.parse(record.value) : record.value, revision: Number(record.revision), updatedAt: stamp(record.updated_at) };
    },
    async save(state, revision, action, entityId, detail = {}) {
      if (!Number.isInteger(revision) || revision < 1) throw conflict();
      const encoded = JSON.stringify(state);
      if (Buffer.byteLength(encoded, 'utf8') > maxBytes) throw Object.assign(new Error('The workspace has reached its edit limit. Export your changes before resetting.'), { status: 413 });
      await initialize();
      const updatedAt = new Date().toISOString();
      let auditDetail = JSON.stringify(detail);
      if (Buffer.byteLength(auditDetail, 'utf8') > 4000) auditDetail = JSON.stringify({ note: 'Large detail omitted; the versioned state contains the saved change.' });
      const [record] = await query(`
        WITH changed AS (
          UPDATE workspace_state
          SET value = $1::jsonb, revision = revision + 1, updated_at = $2::timestamptz
          WHERE id = $3 AND revision = $4
          RETURNING revision, updated_at
        ), audited AS (
          INSERT INTO audit_events (id, workspace_id, action, entity_id, detail, occurred_at)
          SELECT $5::uuid, $3, $6, $7, $8::jsonb, $2::timestamptz FROM changed
          RETURNING id
        )
        SELECT revision, updated_at FROM changed`,
      [encoded, updatedAt, workspaceId, revision, randomUUID(), action, entityId, auditDetail]);
      if (!record) throw conflict();
      return { revision: Number(record.revision), updatedAt: stamp(record.updated_at) };
    },
    async consumeLimit(bucket, maximum, windowSeconds, now = Date.now()) {
      await initialize();
      const window = Math.floor(now / (windowSeconds * 1000));
      const expiresAt = new Date((window + 1) * windowSeconds * 1000).toISOString();
      const [record] = await query(`
        WITH expired AS (DELETE FROM request_limits WHERE expires_at < $3::timestamptz)
        INSERT INTO request_limits (bucket, attempts, expires_at)
        VALUES ($1, 1, $2::timestamptz)
        ON CONFLICT (bucket) DO UPDATE SET attempts = request_limits.attempts + 1
        RETURNING attempts`, [`${bucket}:${window}`, expiresAt, new Date(now).toISOString()]);
      return { allowed: Number(record.attempts) <= maximum, remaining: Math.max(0, maximum - Number(record.attempts)), retryAfter: Math.max(1, Math.ceil((Date.parse(expiresAt) - now) / 1000)) };
    },
  };
}
