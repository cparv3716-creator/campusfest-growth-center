import { env } from '../../lib/server/runtime-env';
import { geminiSettings } from '../../src/gemini-config.mjs';
import { requireAccess } from '../../lib/server/auth';
import { getStore, storageMode } from '../../lib/server/database';
import { requestFromSameOrigin } from '../../src/access.mjs';
import original from '../../public/data/source-data.json';
import { getSnapshot } from '../../src/analytics.mjs';

export type Row = Record<string, any>;
export type Source = Record<string, Row[]>;
const source = original as Source;
export const tableKeys: Record<string, string> = {
  'Daily Marketing': 'activity_id', People: 'person_id', 'Interest and Engagement': 'interaction_id',
  Registrations: 'registration_id', 'Registration History': 'history_id', 'Check-ins': 'event_id',
  Campaigns: 'campaign_id', Targets: 'effective_at',
};
export const owners = ['Meera Iyer', 'Arjun Verma', 'Nisha Rao', 'Dev Malhotra'];

export function initialState() {
  const budgets: Record<string, number> = { C01: 65000, C02: 0, C03: 0, C04: 75000, C05: 50000, C06: 14000, C07: 16000 };
  return {
    campaignSettings: source.Campaigns.map((c) => ({ campaignId: c.campaign_id, name: c.campaign_name, budget: budgets[c.campaign_id] ?? 0, status: ['C02', 'C03'].includes(c.campaign_id) ? 'paused' : 'planned', owner: c.owner_name, startDate: '2026-12-30', endDate: '2027-02-12', notes: ['C02', 'C03'].includes(c.campaign_id) ? 'No base allocation. Reconsider only after a capped pilot supports attendance economics.' : 'Proposed Chennai allocation. Historical spend remains in the source records.' })),
    initiatives: [
      { id: 'P01', name: 'Registration completion', budget: 20000, owner: 'Dev Malhotra', status: 'planned' },
      { id: 'P02', name: 'Attendance activation', budget: 40000, owner: 'Nisha Rao', status: 'planned' },
    ],
    tasks: [
      { id: 'task-partners', title: 'Qualify the first college partners', description: 'Verify eligible student groups and unique reachable audiences before committing the partnership allocation.', campaignId: 'C04', owner: 'Meera Iyer', dueDate: '2027-01-06', status: 'todo', createdAt: '2026-11-26T00:00:00.000Z' },
      { id: 'task-referrals', title: 'Set up a referral pilot with a comparison group', description: 'Track unique registrations and verified attendance. Cap rewards and exclude duplicate identities.', campaignId: 'C05', owner: 'Dev Malhotra', dueDate: '2027-01-08', status: 'todo', createdAt: '2026-11-26T00:00:00.000Z' },
      { id: 'task-conversion', title: 'Investigate confirmed registrants who did not attend', description: 'The historical dataset records the gap but does not explain causes. Design a short survey and an attendance-support experiment.', campaignId: 'C02', owner: 'Arjun Verma', dueDate: '2027-01-10', status: 'in_progress', createdAt: '2026-11-26T00:00:00.000Z' },
    ],
    scenarios: {
      budget: 300000, reserve: 20000, city: 'Chennai', eventStart: '2027-02-13', eventEnd: '2027-02-14', campaignDays: 45,
      base: { identifiedPeople: 4000, registrationRate: .8, attendanceRate: .75, walkIns: 100, capacity: 3200 },
      stretch: { identifiedPeople: 4500, registrationRate: .8, attendanceRate: .8, walkIns: 120, capacity: 3200 },
    },
    overrides: {} as Record<string, Row>, extraRows: {} as Source,
  };
}

export async function loadWorkspace() {
  await requireAccess();
  return (await getStore()).load(initialState());
}

export async function saveWorkspace(state: any, revision: number, action: string, entityId: string, detail: any = {}) {
  await requireAccess();
  return (await getStore()).save(state, revision, action, entityId, detail);
}

export function assertRevision(expected: unknown, current: number) {
  if (!Number.isInteger(expected) || expected !== current) throw Object.assign(new Error('This workspace has changed. Refresh before saving so you can review the latest values.'), { status: 409 });
}

export function effectiveSource(state: any): Source {
  const modified: Source = { ...source };
  for (const [table, key] of Object.entries(tableKeys)) {
    const rows = source[table] ?? [];
    modified[table] = rows.map(r => {
      const patch = state.overrides[`${table}:${r[key]}`];
      return patch ? { ...r, ...patch } : r;
    });
    if (state.extraRows[table]?.length) modified[table] = [...modified[table], ...state.extraRows[table]];
  }
  return modified;
}

export function selectedDate(request: Request) {
  const date = new URL(request.url).searchParams.get('asOf') || '2025-04-20';
  validateDate(date);
  return date;
}

export function validateDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(`${value}T00:00:00Z`)) || new Date(`${value}T00:00:00Z`).toISOString().slice(0,10) !== value) throw Object.assign(new Error('Choose a valid date in YYYY-MM-DD format.'), { status: 400 });
}

export function json(value: any, status = 200) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}

export function apiError(error: any) {
  const status = Number.isInteger(error?.status) ? error.status : 500;
  if (status >= 500) console.error('Workspace request failed', { status });
  return json({ error: status < 500 ? error.message : 'The request could not be completed. Please try again.' }, status);
}

export async function body(request: Request) {
  await requireAccess();
  if (!requestFromSameOrigin(request)) throw Object.assign(new Error('This request came from a different site.'), { status: 403 });
  const text = await request.text();
  if (text.length > 100000) throw Object.assign(new Error('The request is too large.'), { status: 413 });
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Expected an object.');
    return parsed;
  } catch { throw Object.assign(new Error('The request must contain a valid JSON object.'), { status: 400 }); }
}

export function cleanText(value: any, name: string, max = 250, required = false) {
  const text = typeof value === 'string' ? value.trim() : '';
  if ((required && !text) || text.length > max) throw Object.assign(new Error(`${name} ${required ? 'is required and ' : ''}must be at most ${max} characters.`), { status: 400 });
  return text;
}

export function number(value: any, name: string, min = 0, max = 1000000000) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw Object.assign(new Error(`${name} must be a number between ${min} and ${max}.`), { status: 400 });
  return value;
}

export async function stateResponse(request: Request) {
  const { state, revision, updatedAt } = await loadWorkspace();
  const snapshot = getSnapshot(effectiveSource(state), selectedDate(request));
  return { snapshot, campaignSettings: state.campaignSettings, initiatives: state.initiatives, tasks: state.tasks, scenarios: state.scenarios, revision, updatedAt, editedRecordCount: Object.keys(state.overrides).length, storage: { mode: storageMode(), persistent: true },
    ai: geminiSettings(env) };
}
