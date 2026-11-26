import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getSnapshot, getCampaignDetail, projectScenario, parseSourceTimestamp, safeDivide } from '../src/analytics.mjs';

const raw = JSON.parse(readFileSync(new URL('../public/data/source-data.json', import.meta.url), 'utf8'));
const final = getSnapshot(raw);
const copy = value => structuredClone(value);
const closeTo = (actual, expected, tolerance = 1e-10) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);

function fixture() {
  return {
    'Read me': [], 'Field guide': [],
    Event: [{ event_name: 'Synthetic test event', history_start: '2025-04-01', history_end: '2025-04-20', event_starts_at: '2025-04-12 10:00:00', event_ends_at: '2025-04-13 20:00:00', fictional: true, timezone: 'Asia/Kolkata', currency: 'INR' }],
    Targets: [{ effective_at: '2025-04-01 09:00:00', identified_external_people_goal: 10, registration_goal: 8, unique_external_visitors_goal: 5, marketing_budget_inr: 1000, target_version: 'Test plan' }],
    Campaigns: [{ campaign_id: 'C1', campaign_name: 'Test campaign', owner_name: 'Test owner', owner_id: 'O1', channel: 'test', created_at: '2025-04-01 09:00:00' }],
    'Daily Marketing': [{ activity_id: 'A1', campaign_id: 'C1', campaign_name: 'Test campaign', activity_date: '2025-04-10', marketing_spend_inr: 100, impressions: 1000, clicks: 40, reported_reach: 800, landing_page_sessions: 30, registration_starts: 20 }],
    People: [
      { person_id: 'P1', person_name: 'Same Name', person_type: 'external', first_seen_at: '2025-04-07 09:00:00', first_campaign_id: 'C1' },
      { person_id: 'P2', person_name: 'Same Name', person_type: 'external', first_seen_at: '2025-04-12 09:00:00', first_campaign_id: null },
      { person_id: 'STAFF', person_type: 'staff', first_seen_at: '2025-04-01 09:00:00', first_campaign_id: 'C1' },
      { person_id: 'INTERNAL', person_type: 'internal', first_seen_at: '2025-04-01 09:00:00', first_campaign_id: 'C1' },
      { person_id: 'TEST', person_type: 'test', first_seen_at: '2025-04-01 09:00:00', first_campaign_id: 'C1' },
    ],
    Registrations: [{ registration_id: 'R1', person_id: 'P1', campaign_id: 'C1', registered_at: '2025-04-07 10:00:00' }],
    'Registration History': [
      { history_id: 'H1', registration_id: 'R1', person_id: 'P1', campaign_id: 'C1', effective_at: '2025-04-07 10:00:00', status: 'interested' },
      { history_id: 'H2', registration_id: 'R1', person_id: 'P1', campaign_id: 'C1', effective_at: '2025-04-08 10:00:00', status: 'confirmed' },
      { history_id: 'H3', registration_id: 'R1', person_id: 'P1', campaign_id: 'C1', effective_at: '2025-04-10T23:59:59+05:30', status: 'cancelled' },
      { history_id: 'H4', registration_id: 'R1', person_id: 'P1', campaign_id: 'C1', effective_at: '2025-04-11T00:00:00+05:30', status: 'confirmed' },
    ],
    'Check-ins': [
      { event_id: 'V1', person_id: 'P1', registration_id: 'R1', campaign_id: 'C1', occurred_at: '2025-04-12 10:00:00', result: 'admitted', verification: 'verified', source: 'scanner' },
      { event_id: 'V2', person_id: 'P1', registration_id: 'R1', campaign_id: 'C1', occurred_at: '2025-04-13 10:00:00', result: 'admitted', verification: 'verified', source: 'manual' },
      { event_id: 'V3', person_id: 'P2', registration_id: null, campaign_id: null, occurred_at: '2025-04-13 10:00:00', result: 'admitted', verification: 'verified', source: 'manual' },
      { event_id: 'V4', person_id: 'STAFF', occurred_at: '2025-04-12 10:00:00', result: 'admitted', verification: 'verified' },
      { event_id: 'V5', person_id: 'TEST', occurred_at: '2025-04-12 10:00:00', result: 'admitted', verification: 'verified' },
      { event_id: 'V6', person_id: 'INTERNAL', occurred_at: '2025-04-12 10:00:00', result: 'admitted', verification: 'verified' },
    ],
    'Interest and Engagement': [],
  };
}

test('final baseline reconciles external people, registrations, admissions, distinct visitors and costs', () => {
  const expected = { identifiedExternalPeople: 3625, campaignIdentifiedPeople: 3500, registrations: 2800,
    confirmed: 2500, cancelled: 183, interested: 29, waitlisted: 88, statusUnknown: 0,
    attendees: 2050, registeredAttendees: 1925, confirmedAttendees: 1925, unregisteredAttendees: 125,
    attributedAttendees: 1925, unattributedAttendees: 125, verifiedAdmissions: 3250, confirmedNoShows: 575,
    spend: 274000, credits: 6500, grossSpend: 280500,
    impressions: 1029015, clicks: 32070, reportedReachSum: 666297, sessions: 24645, anonymousRegistrationStarts: 5548 };
  for (const [field, value] of Object.entries(expected)) assert.equal(final.totals[field], value, field);
  closeTo(final.rates.registrationRate, .8);
  closeTo(final.rates.attendanceRate, .6875);
  closeTo(final.rates.confirmedAttendanceRate, .77);
  closeTo(final.rates.costPerAttendee, 274000 / 2050);
  closeTo(final.rates.costPerAttributedAttendee, 274000 / 1925);
  assert.equal(final.synthetic, true);
  assert.equal(final.dataQuality.complete, true);
});

test('campaign rows reconcile while preserving unregistered, unattributed visitors separately', () => {
  const expected = [
    ['C01', 600, 520, 390, 42000], ['C02', 960, 680, 340, 93000],
    ['C03', 490, 350, 175, 59000], ['C04', 500, 450, 385, 31000],
    ['C05', 410, 350, 275, 19000], ['C06', 290, 250, 195, 14000], ['C07', 250, 200, 165, 16000],
  ];
  for (const [id, identified, registrations, attendees, spend] of expected) {
    const row = final.campaigns.find(item => item.campaignId === id);
    assert.deepEqual([row.identifiedPeople, row.registrations, row.attendees, row.spend], [identified, registrations, attendees, spend]);
    closeTo(row.costPerAttendee, spend / attendees);
    closeTo(row.attendanceRate, attendees / registrations);
  }
  assert.equal(final.campaigns.reduce((total, row) => total + row.attendees, 0) + final.totals.unattributedAttendees, final.totals.attendees);
  assert.equal(final.campaigns.reduce((total, row) => total + row.spend, 0), final.totals.spend);
  assert.equal(getCampaignDetail(raw, 'DOES-NOT-EXIST'), null);
  assert.equal(getCampaignDetail(raw, 'C06').confirmedNoShows, 30, 'internal confirmations must not inflate organic no-shows');
});

test('dated snapshots apply contemporaneous targets, statuses, spend and outcomes', () => {
  const cases = [
    ['2025-03-14', 2329, 1506, 1255, 0, 189575, 1800, 240000, 'pre-event'],
    ['2025-03-15', 2393, 1562, 1279, 0, 189575, 2200, 300000, 'pre-event'],
    ['2025-04-11', 3500, 2800, 2500, 0, 276500, 2200, 300000, 'pre-event'],
    ['2025-04-12', 3580, 2800, 2500, 1430, 276500, 2200, 300000, 'during-event'],
    ['2025-04-13', 3625, 2800, 2500, 2050, 276500, 2200, 300000, 'post-event'],
  ];
  for (const [date, people, regs, confirmed, attendees, spend, goal, budget, phase] of cases) {
    const snapshot = getSnapshot(raw, date);
    assert.deepEqual([snapshot.totals.identifiedExternalPeople, snapshot.totals.registrations, snapshot.totals.confirmed, snapshot.totals.attendees, snapshot.totals.spend], [people, regs, confirmed, attendees, spend], date);
    assert.equal(snapshot.target.unique_external_visitors_goal, goal, date);
    assert.equal(snapshot.target.marketing_budget_inr, budget, date);
    assert.equal(snapshot.phase, phase, date);
    if (phase !== 'post-event') assert.equal(snapshot.totals.confirmedNoShows, null, 'not-yet-attended is not an observed no-show');
  }
});

test('post-event credits affect only their posting dates and update channel CPA', () => {
  const before = getSnapshot(raw, '2025-04-15');
  const firstCredit = getSnapshot(raw, '2025-04-16');
  const secondCredit = getSnapshot(raw, '2025-04-18');
  assert.equal(before.totals.spend, 276500);
  assert.equal(firstCredit.totals.spend, 274500);
  assert.equal(secondCredit.totals.spend, 274000);
  assert.equal(before.campaigns.find(row => row.campaignId === 'C03').spend, 61000);
  assert.equal(firstCredit.campaigns.find(row => row.campaignId === 'C03').spend, 59000);
  assert.equal(secondCredit.trend.find(row => row.date === '2025-04-18').dailySpend, -500);
});

test('identical import retries never add people, spend, status changes or admissions', () => {
  assert.deepEqual(final.dataQuality.duplicateCounts, { 'Daily Marketing': 2, 'Registration History': 4, 'Check-ins': 20 });
  const changed = copy(raw);
  for (const name of ['People', 'Registrations', 'Daily Marketing', 'Registration History', 'Check-ins']) changed[name].push(copy(changed[name][0]));
  const snapshot = getSnapshot(changed);
  assert.deepEqual(snapshot.totals, final.totals);
  assert.deepEqual(snapshot.rates, final.rates);
  assert.deepEqual(snapshot.trend, final.trend);
  assert.equal(snapshot.dataQuality.duplicatesRemoved, 31);
});

test('names are display labels, repeated-day admissions count once, and non-external identities are excluded', () => {
  const data = fixture();
  const snapshot = getSnapshot(data);
  assert.equal(snapshot.totals.identifiedExternalPeople, 2);
  assert.equal(snapshot.totals.attendees, 2, 'different people with identical names remain distinct');
  assert.equal(snapshot.totals.verifiedAdmissions, 3, 'repeat admissions are events, not distinct visitors');
  assert.equal(snapshot.totals.registeredAttendees, 1);
  assert.equal(snapshot.totals.unregisteredAttendees, 1);
  assert.equal(snapshot.rates.attendanceRate, 1, 'walk-in is excluded from registration cohort conversion');
  data['Check-ins'] = data['Check-ins'].map(row => row.person_id === 'P2' ? { ...row, verification: 'unverified' } : row);
  assert.equal(getSnapshot(data).totals.attendees, 1);
  data['Check-ins'] = data['Check-ins'].map(row => row.person_id === 'P1' ? { ...row, result: 'denied' } : row);
  assert.equal(getSnapshot(data).totals.attendees, 0);
});

test('latest eligible full-state history resolves cancellation and reconfirmation without adding registrations', () => {
  const data = fixture();
  assert.equal(getSnapshot(data, '2025-04-08').totals.confirmed, 1);
  assert.equal(getSnapshot(data, '2025-04-10').totals.cancelled, 1);
  assert.equal(getSnapshot(data, '2025-04-10').totals.confirmed, 0);
  const reconfirmed = getSnapshot(data, '2025-04-11');
  assert.equal(reconfirmed.totals.confirmed, 1);
  assert.equal(reconfirmed.totals.registrations, 1);
  assert.equal(reconfirmed.totals.attendees, 0);
});

test('end-of-day uses IST with an exclusive next-midnight boundary for explicit UTC timestamps too', () => {
  const data = fixture();
  data['Check-ins'] = [
    { event_id: 'B1', person_id: 'P1', registration_id: 'R1', campaign_id: 'C1', occurred_at: '2025-04-12T18:29:59Z', result: 'admitted', verification: 'verified' },
    { event_id: 'B2', person_id: 'P2', campaign_id: null, occurred_at: '2025-04-12T18:30:00Z', result: 'admitted', verification: 'verified' },
  ];
  assert.equal(getSnapshot(data, '2025-04-12').totals.attendees, 1);
  assert.equal(getSnapshot(data, '2025-04-13').totals.attendees, 2);
  assert.equal(parseSourceTimestamp('2025-04-12 23:59:59'), Date.parse('2025-04-12T18:29:59Z'));
  assert.throws(() => getSnapshot(data, '2025-02-30'), /valid YYYY-MM-DD/);
  assert.throws(() => getSnapshot(data, 'tomorrow'), /valid YYYY-MM-DD/);
});

test('future outcome rows cannot influence an earlier snapshot or its scenario calibration', () => {
  const date = '2025-03-14';
  const cutoff = Date.parse('2025-03-15T00:00:00+05:30');
  const reduced = copy(raw);
  const fields = { Campaigns: 'created_at', 'Daily Marketing': 'activity_date', People: 'first_seen_at',
    'Interest and Engagement': 'occurred_at', Registrations: 'registered_at', 'Registration History': 'effective_at',
    'Check-ins': 'occurred_at', Targets: 'effective_at' };
  for (const [table, field] of Object.entries(fields)) reduced[table] = reduced[table].filter(row => parseSourceTimestamp(row[field]) < cutoff);
  const fullView = getSnapshot(raw, date);
  assert.deepEqual(fullView, getSnapshot(reduced, date));
  const scenario = projectScenario(fullView, { identifiedPeople: 4000, registrationRate: .8, attendanceRate: .75, walkIns: 100, budget: 300000 });
  assert.equal(scenario.comparison.historicalAttendanceRate, null);
  assert.equal(scenario.comparison.historicalCostPerAttributedAttendee, null);
});

test('editing underlying spend and adding a newly verified visitor recomputes affected metrics', () => {
  const changed = copy(raw);
  const activityId = changed['Daily Marketing'][0].activity_id;
  changed['Daily Marketing'] = changed['Daily Marketing'].map(row => row.activity_id === activityId ? { ...row, marketing_spend_inr: row.marketing_spend_inr + 1000 } : row);
  const before = getSnapshot(changed);
  assert.equal(before.totals.spend, 275000);
  closeTo(before.campaigns.find(row => row.campaignId === 'C06').costPerAttendee, 15000 / 195);
  changed['Check-ins'].push({ event_id: 'TEST-NEW-VISIT', person_id: 'E0393', registration_id: 'R0393', campaign_id: 'C01', occurred_at: '2025-04-13 18:00:00', result: 'admitted', verification: 'verified', source: 'manual' });
  const after = getSnapshot(changed);
  assert.equal(after.totals.attendees, 2051);
  assert.equal(after.totals.registeredAttendees, 1926);
  assert.equal(after.totals.confirmedNoShows, 574);
  assert.equal(after.campaigns.find(row => row.campaignId === 'C01').attendees, 391);
  assert.equal(getSnapshot(changed, '2025-04-12').totals.attendees, 1430);
});

test('missing sources are unknown, empty observed sources are zero, and zero denominators remain null', () => {
  const data = fixture();
  delete data['Check-ins'];
  let snapshot = getSnapshot(data);
  assert.equal(snapshot.totals.attendees, null);
  assert.equal(snapshot.rates.costPerAttendee, null);
  assert.equal(snapshot.totals.registrations, 1);
  assert.equal(snapshot.dataQuality.complete, false);
  assert.ok(snapshot.dataQuality.missingTables.includes('Check-ins'));
  data['Check-ins'] = [];
  snapshot = getSnapshot(data);
  assert.equal(snapshot.totals.attendees, 0);
  assert.equal(snapshot.rates.costPerAttendee, null);
  assert.equal(getSnapshot({}).totals.spend, null);
  assert.equal(getSnapshot({}).target, null);
  assert.equal(safeDivide(1, 0), null);
  assert.equal(safeDivide(null, 10), null);
  assert.equal(safeDivide(1, Number.NaN), null);
});

test('conflicting source IDs and invalid numeric observations are disclosed instead of silently chosen', () => {
  const data = fixture();
  data['Daily Marketing'].push({ ...data['Daily Marketing'][0], marketing_spend_inr: 900 });
  let snapshot = getSnapshot(data);
  assert.equal(snapshot.dataQuality.conflictingIds['Daily Marketing'], 1);
  assert.equal(snapshot.dataQuality.complete, false);
  assert.equal(snapshot.totals.spend, 0, 'ambiguous record is excluded rather than selecting one copy');
  data['Daily Marketing'] = [{ ...data['Daily Marketing'][0], marketing_spend_inr: null }];
  snapshot = getSnapshot(data);
  assert.equal(snapshot.totals.spend, null);
  assert.equal(snapshot.rates.costPerAttendee, null);
  assert.equal(snapshot.dataQuality.invalidNumbers.marketing_spend_inr, 1);
});

test('follow-up cohorts exclude opted-out identities and keep anonymous starts distinct', () => {
  assert.deepEqual([final.engagement.identifiedRegistrationStarters, final.engagement.unregisteredPeople,
    final.engagement.unregisteredNotOptedOut, final.engagement.abandonedIdentifiedStarts,
    final.engagement.recoverableIdentifiedStarts, final.engagement.optedOutPeople], [3075, 700, 540, 275, 115, 229]);
  assert.notEqual(final.engagement.identifiedRegistrationStarters, final.totals.anonymousRegistrationStarts);
  const paid = getCampaignDetail(raw, 'C02');
  assert.equal(paid.engagement.abandonedIdentifiedStarts, 100);
  assert.equal(paid.recoverableIdentifiedStarts, 0, 'all 100 identified paid-social abandoners have a recorded opt-out');
  const data = fixture();
  data.Registrations = []; data['Registration History'] = []; data['Check-ins'] = [];
  data['Interest and Engagement'] = [
    { interaction_id: 'I1', person_id: 'P1', campaign_id: 'C1', occurred_at: '2025-04-07 10:00:00', event_type: 'registration_start' },
    { interaction_id: 'I2', person_id: 'P1', campaign_id: 'OTHER', occurred_at: '2025-04-08 10:00:00', event_type: 'opted_out' },
  ];
  assert.equal(getCampaignDetail(data, 'C1').recoverableIdentifiedStarts, 0, 'opt-out follows the person across campaign contexts');
});

test('trend counts first visits rather than double-counting two-day footfall and reconciles to headline totals', () => {
  assert.equal(final.trend.find(row => row.date === '2025-04-12').dailyAttendees, 1430);
  assert.equal(final.trend.find(row => row.date === '2025-04-13').dailyAttendees, 620);
  const last = final.trend.at(-1);
  for (const key of ['identifiedExternalPeople', 'campaignIdentifiedPeople', 'registrations', 'attendees', 'spend']) assert.equal(last[key], final.totals[key]);
  const later = getSnapshot(raw, '2026-11-26');
  assert.equal(later.coverage.beyondSourceRange, true);
  assert.equal(later.trend.at(-1).date, '2025-04-20');
  assert.equal(later.totals.attendees, 2050);
});

test('scenario arithmetic is explicit, validates rates, exposes capacity and does not invent missing assumptions', () => {
  const base = projectScenario(final, { identifiedPeople: 4000, registrationRate: .8, attendanceRate: .75, walkIns: 100, budget: 300000 });
  assert.equal(base.status, 'ready'); assert.equal(base.registrations, 3200); assert.equal(base.attendees, 2500);
  assert.equal(base.costPerAttendee, 120); assert.equal(base.costPerRegisteredAttendee, 125);
  assert.equal(base.assumptions.capacity, null); assert.equal(base.capacityBinding, null);
  const stretch = projectScenario(final, { identifiedPeople: 4500, registrationRate: .8, attendanceRate: .8, walkIns: 120, budget: 300000 });
  assert.equal(stretch.attendees, 3000);
  const capped = projectScenario(final, { ...stretch.assumptions, capacity: 2800 });
  assert.equal(capped.attendees, 2800); assert.equal(capped.unconstrainedAttendees, 3000); assert.equal(capped.capacityBinding, true);
  assert.equal(projectScenario(final, {}).status, 'incomplete');
  assert.equal(projectScenario(final, { ...base.assumptions, attendanceRate: 1.1 }).status, 'invalid');
  const zero = projectScenario(final, { identifiedPeople: 0, registrationRate: 0, attendanceRate: 0, walkIns: 0, budget: 0 });
  assert.equal(zero.costPerAttendee, null); assert.equal(zero.comparison.requiredAttributedCpaChange, null);
});

test('source tables remain intact, output is JSON serializable, and chronological row order does not change results', () => {
  const data = fixture();
  const before = JSON.stringify(data);
  const expected = getSnapshot(data);
  getCampaignDetail(data, 'C1');
  assert.equal(JSON.stringify(data), before);
  assert.deepEqual(JSON.parse(JSON.stringify(expected)), expected);
  for (const name of ['Registrations', 'Registration History', 'Check-ins', 'People', 'Daily Marketing']) data[name].reverse();
  assert.deepEqual(getSnapshot(data), expected);
  assert.equal(Object.keys(raw).length, 11);
  assert.equal(raw['Check-ins'].length, 3390, 'original import rows remain available for testing');
});
