import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createWorkspaceStore } from '../src/persistence.mjs';

const connect = db => (text, values) => db.query(text, values).then(result => result.rows);
const initial = () => ({ tasks: [], overrides: {}, scenarios: { budget: 300000 } });

test('real PostgreSQL compare-and-swap writes survive a database close and reopen', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'campusfest-pg-'));
  let db = new PGlite(directory);
  try {
    let store = createWorkspaceStore(connect(db));
    assert.equal((await store.load(initial())).revision, 1);
    const state = initial();
    state.tasks.push({ id: 'reviewed-task', title: 'Investigate attendance', owner: 'Prem', dueDate: '2027-01-06', status: 'todo' });
    state.scenarios.budget = 420000;
    const saved = await store.save(state, 1, 'task_created', 'reviewed-task', { confirmedByUser: true });
    assert.equal(saved.revision, 2);
    await db.close();
    db = new PGlite(directory);
    store = createWorkspaceStore(connect(db));
    const reloaded = await store.load(initial());
    assert.equal(reloaded.revision, 2);
    assert.equal(reloaded.state.tasks[0].id, 'reviewed-task');
    assert.equal(reloaded.state.scenarios.budget, 420000);
    const audit = (await db.query('SELECT action, entity_id, detail FROM audit_events')).rows;
    assert.equal(audit.length, 1);
    assert.equal(audit[0].detail.confirmedByUser, true);
  } finally { await db.close(); await rm(directory, { recursive: true, force: true }); }
});

test('simultaneous edits from one revision commit one state and one audit event', async () => {
  const db = new PGlite();
  try {
    const store = createWorkspaceStore(connect(db));
    await store.load(initial());
    const results = await Promise.allSettled([
      store.save({ ...initial(), winner: 'A' }, 1, 'edited', 'A'),
      store.save({ ...initial(), winner: 'B' }, 1, 'edited', 'B'),
    ]);
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(results.find(result => result.status === 'rejected').reason.status, 409);
    assert.equal((await store.load(initial())).revision, 2);
    assert.equal(Number((await db.query('SELECT count(*) AS count FROM audit_events')).rows[0].count), 1);
  } finally { await db.close(); }
});

test('an audit failure rolls back the state change within the same PostgreSQL statement', async () => {
  const db = new PGlite();
  try {
    const store = createWorkspaceStore(connect(db));
    await store.load(initial());
    await db.exec('ALTER TABLE audit_events ADD CONSTRAINT reject_test_audit CHECK (false)');
    await assert.rejects(store.save({ tasks: ['must not persist'] }, 1, 'edited', 'test'));
    const record = await store.load(initial());
    assert.equal(record.revision, 1);
    assert.deepEqual(record.state, initial());
  } finally { await db.close(); }
});

test('workspace initialization is idempotent and stable IDs keep independent workspaces isolated', async () => {
  const db = new PGlite();
  try {
    const first = createWorkspaceStore(connect(db), { workspaceId: 'first' });
    const second = createWorkspaceStore(connect(db), { workspaceId: 'second' });
    await first.load(initial());
    await first.save({ ...initial(), overrides: { 'Daily Marketing:A001': { spend_inr: 2400 } } }, 1, 'record_updated', 'A001');
    await second.load(initial());
    assert.equal((await first.load({ tasks: ['do not overwrite'] })).revision, 2);
    assert.deepEqual((await second.load(initial())).state.overrides, {});
  } finally { await db.close(); }
});

test('persistent rate limits hold across store instances and expire at the window boundary', async () => {
  const db = new PGlite();
  try {
    const first = createWorkspaceStore(connect(db));
    const second = createWorkspaceStore(connect(db));
    const now = Date.parse('2026-11-26T12:00:00Z');
    assert.equal((await first.consumeLimit('hashed-address', 2, 60, now)).allowed, true);
    assert.equal((await second.consumeLimit('hashed-address', 2, 60, now)).allowed, true);
    assert.equal((await first.consumeLimit('hashed-address', 2, 60, now)).allowed, false);
    assert.equal((await second.consumeLimit('hashed-address', 2, 60, now + 60000)).allowed, true);
  } finally { await db.close(); }
});

test('oversize UTF-8 state is rejected before any edit is committed', async () => {
  const db = new PGlite();
  try {
    const store = createWorkspaceStore(connect(db), { maxBytes: 100 });
    await store.load(initial());
    await assert.rejects(store.save({ text: '界'.repeat(60) }, 1, 'edited', 'test'), error => error.status === 413);
    assert.equal((await store.load(initial())).revision, 1);
  } finally { await db.close(); }
});
