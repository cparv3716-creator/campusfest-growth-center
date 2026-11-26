import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { queryRecords } from '../src/queries.mjs';
import { dataAssistant } from '../src/data-assistant.mjs';
import { getSnapshot } from '../src/analytics.mjs';

const raw = JSON.parse(readFileSync(new URL('../public/data/source-data.json', import.meta.url), 'utf8'));
const snapshot = getSnapshot(raw);
const attendanceQuery = {
  table: 'Check-ins', externalOnly: true,
  filters: [{ field: 'result', value: 'admitted' }, { field: 'verification', value: 'verified' }],
  aggregate: { op: 'count_distinct', field: 'person_id' },
};

test('review: raw queries reject impossible calendar dates rather than silently rolling them forward', () => {
  for(const asOf of ['2025-02-30','2025-13-01','2025-04-31','2025-4-20']) {
    assert.throws(() => queryRecords(raw, { ...attendanceQuery, asOf }), /date/i);
  }
});

test('review: an observed empty spending interval has zero spend, consistent with the dashboard', () => {
  const asOf = '2025-01-19';
  assert.equal(getSnapshot(raw, asOf).totals.spend, 0);
  assert.equal(queryRecords(raw, { table: 'Daily Marketing', asOf, aggregate: { op: 'sum', field: 'marketing_spend_inr' } }).value, 0);
});

test('review: invalid identity dates cannot re-enter attendee totals through the raw query join', () => {
  const changed = structuredClone(raw);
  changed.People.find(row => row.person_id === 'E0001').first_seen_at = '2025-02-30';
  const expected = getSnapshot(changed).totals.attendees;
  assert.equal(expected, 2049);
  assert.equal(queryRecords(changed, attendanceQuery).value, expected);
});

test('review: latest status queries must respect whether the referenced registration exists by the cutoff', () => {
  const changed = structuredClone(raw);
  changed.Registrations.find(row => row.registration_id === 'R0001').registered_at = '2025-04-21 10:00:00';
  const expected = getSnapshot(changed, '2025-04-20').totals.confirmed;
  assert.equal(expected, 2499);
  assert.equal(queryRecords(changed, {
    table: 'Registration History', asOf: '2025-04-20',
    filters: [{ field: 'status', value: 'confirmed' }],
    aggregate: { op: 'count_distinct', field: 'person_id' },
  }).value, expected);
});

test('review: conflicting source IDs are excluded consistently instead of selecting a convenient copy', () => {
  const changed=structuredClone(raw);
  changed['Daily Marketing'].push({...changed['Daily Marketing'][0],marketing_spend_inr:900000});
  changed.People.push({...changed.People.find(row=>row.person_id==='E0001'),person_type:'internal'});
  const expected=getSnapshot(changed);
  const spend=queryRecords(changed,{table:'Daily Marketing',aggregate:{op:'sum',field:'marketing_spend_inr'}});
  const attendance=queryRecords(changed,attendanceQuery);
  assert.equal(spend.value,expected.totals.spend);
  assert.equal(attendance.value,expected.totals.attendees);
  assert.equal(spend.dataQuality.conflictingIds['Daily Marketing'],1);
  assert.equal(attendance.dataQuality.conflictingIds.People,1);
  assert.ok(spend.warnings.length>0);
});

test('review: invalid numeric observations make an aggregate unknown rather than a misleading partial sum', () => {
  const changed=structuredClone(raw);
  const id=changed['Daily Marketing'][0].activity_id;
  changed['Daily Marketing']=changed['Daily Marketing'].map(row=>row.activity_id===id?{...row,marketing_spend_inr:null}:row);
  const result=queryRecords(changed,{table:'Daily Marketing',aggregate:{op:'sum',field:'marketing_spend_inr'}});
  assert.equal(result.value,getSnapshot(changed).totals.spend);
  assert.equal(result.value,null);
  assert.equal(result.dataQuality.invalidNumbers['Daily Marketing:marketing_spend_inr'],1);
});

test('review: missing cost observations must not be formatted as free acquisition', () => {
  const unknown = structuredClone(snapshot);
  unknown.totals.spend = null;
  unknown.campaigns = unknown.campaigns.map(row => ({ ...row, spend: null, costPerAttendee: null }));
  const answer = dataAssistant('Which campaign is most efficient?', [], unknown, { tasks: [] });
  assert.doesNotMatch(answer.content, /₹0(?:\.00)?\b/);
  assert.match(answer.content, /unavailable|unknown|missing|insufficient|cannot/i);
});

test('review: the saved future budget is answered from current planning state, not a historical CPA ranking', () => {
  const state = { tasks: [], campaignSettings: [], initiatives: [], scenarios: { budget: 420000, reserve: 20000 } };
  const answer = dataAssistant('What is our planned budget?', [], snapshot, state);
  assert.match(answer.content.replace(/,/g, ''), /420000/);
});

test('review: a read-only task question must not propose a new task', () => {
  const state = { tasks: [{ id: 'one', title: 'Verify college capacity', owner: 'Meera Iyer', dueDate: '2027-01-08', status: 'todo' }] };
  const answer = dataAssistant('What is the deadline for the Verify college capacity task?', [], snapshot, state);
  assert.equal(answer.proposedAction, null);
  assert.match(answer.content, /2027-01-08|8 January|January 8/);
});

test('review: the offered attendee-loss question produces a diagnosis from current data', () => {
  const answer = dataAssistant('Where are we losing potential attendees?', [], snapshot, { tasks: [] });
  assert.doesNotMatch(answer.content, /cannot reliably interpret/);
  assert.match(answer.content.replace(/,/g, ''), /575|875|275|700/);
});
