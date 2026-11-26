import { neon } from '@neondatabase/serverless';
import { createWorkspaceStore } from '../src/persistence.mjs';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is missing. Configure it securely before applying the schema.');
  process.exit(1);
}
try {
  const sql = neon(process.env.DATABASE_URL);
  const store = createWorkspaceStore((text, values) => sql.query(text, values));
  await store.initialize();
  console.log('Workspace, audit and request-limit tables are ready. Existing state was preserved.');
} catch {
  console.error('Database setup failed. Check the connection and permissions in your provider console. Credentials were not printed.');
  process.exit(1);
}
