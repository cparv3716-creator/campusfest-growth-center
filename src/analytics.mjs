/** Pure, framework-independent analytics for the original attendee workbook. */
export const DEFAULT_AS_OF = '2025-04-20';
export const TIMEZONE = 'Asia/Kolkata';
const IST_OFFSET_MS = 330 * 60_000;
const DAY_MS = 86_400_000;
const STATUSES = ['confirmed', 'waitlisted', 'interested', 'cancelled'];

export const TABLE_KEYS = Object.freeze({
  Campaigns: 'campaign_id',
  'Daily Marketing': 'activity_id',
  People: 'person_id',
  'Interest and Engagement': 'interaction_id',
  Registrations: 'registration_id',
  'Registration History': 'history_id',
  'Check-ins': 'event_id',
});
const DATE_FIELDS = {
  Campaigns: 'created_at', 'Daily Marketing': 'activity_date', People: 'first_seen_at',
  'Interest and Engagement': 'occurred_at', Registrations: 'registered_at',
  'Registration History': 'effective_at', 'Check-ins': 'occurred_at', Targets: 'effective_at',
};
const REQUIRED_TABLES = ['Event', 'Targets', ...Object.keys(TABLE_KEYS)];

export const METRIC_DEFINITIONS = Object.freeze([
  { metric: 'attendees', definition: 'Distinct external person IDs with at least one admitted AND verified check-in at or before the selected end of day. Repeat admissions, return visits, and multiple days count once.', sources: ['People', 'Check-ins'] },
  { metric: 'registrations', definition: 'Distinct external people with a registration created by the cutoff, regardless of current status. A new status version is not a new registration or person.', sources: ['People', 'Registrations'] },
  { metric: 'confirmed', definition: 'External registered people whose latest eligible registration state is confirmed. Each registration is resolved separately. For multiple registrations per person, confirmed takes precedence over waitlisted, interested, and cancelled.', sources: ['Registrations', 'Registration History'] },
  { metric: 'attendanceRate', definition: 'Registered external people who attended divided by external registrants. Unregistered walk-ins are excluded from both numerator and denominator.', sources: ['People', 'Registrations', 'Check-ins'] },
  { metric: 'confirmedAttendanceRate', definition: 'Currently confirmed external registrants who attended divided by currently confirmed external registrants. Confirmation is not attendance.', sources: ['Registrations', 'Registration History', 'Check-ins'] },
  { metric: 'spend', definition: 'Net posted marketing debits less vendor credits through the selected date, in whole INR. Negative credit records are retained on their posting dates.', sources: ['Daily Marketing'] },
  { metric: 'campaignAttribution', definition: 'Identified people use their first_campaign_id. Registrations use the earliest registration per person. Attendance uses the first qualifying check-in per person. Mismatches are disclosed; source attribution does not prove incremental impact. Registration rates use the first-source identified cohort, and attendance rates use the campaign registration cohort.', sources: ['People', 'Registrations', 'Check-ins'] },
  { metric: 'reportedReachSum', definition: 'Sum of daily platform-reported reach observations. Cross-day and cross-campaign overlap is unknown; this is not unique audience size. Anonymous sessions and form starts also count events, not identified people.', sources: ['Daily Marketing'] },
  { metric: 'optOuts', definition: 'Distinct identified external people with an opted_out interaction by the cutoff. No re-subscription event exists in the source. No recorded opt-out is not proof of consent.', sources: ['Interest and Engagement'] },
  { metric: 'target', definition: 'Latest complete Targets version effective by the selected end of day. Future target revisions and future outcomes are excluded from historical views.', sources: ['Targets'] },
  { metric: 'costPerAttendee', definition: 'Net posted marketing spend divided by observed unique external attendees. A descriptive average, not a marginal acquisition price or causal return. Unattributed walk-ins have unknown acquisition cost.', sources: ['Daily Marketing', 'Check-ins', 'People'] },
]);

export function safeDivide(numerator, denominator) {
  return typeof numerator === 'number' && Number.isFinite(numerator)
    && typeof denominator === 'number' && Number.isFinite(denominator) && denominator > 0
    ? numerator / denominator : null;
}

function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** Naive Excel timestamps have the workbook's explicit IST meaning. */
export function parseSourceTimestamp(value) {
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : null;
  if (typeof value !== 'string') return null;
  let text = value.trim();
  if (!validDay(text.slice(0, 10))) return null;
  if (text.length === 10) text += 'T00:00:00';
  else text = text.replace(' ', 'T');
  if (!/(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)) text += '+05:30';
  const number = Date.parse(text);
  return Number.isFinite(number) ? number : null;
}

function number(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value.trim())) return Number(value);
  return null;
}
function key(value) { return typeof value === 'string' && value.trim() ? value : null; }
function dayKey(timestamp) { return new Date(timestamp + IST_OFFSET_MS).toISOString().slice(0, 10); }
function canonical(row) { return JSON.stringify(Object.keys(row).sort().map(k => [k, row[k]])); }
function intersectSize(a, b) { let count = 0; for (const id of a) if (b.has(id)) count++; return count; }
function difference(a, b) { return new Set([...a].filter(id => !b.has(id))); }
function nullable(value, available) { return available ? value : null; }
function countIssue(quality, category, name, count = 1) {
  quality[category][name] = (quality[category][name] || 0) + count;
}
function sortDated(rows, field, idField) {
  return rows.map(row => ({ row, timestamp: parseSourceTimestamp(row[field]) }))
    .sort((a, b) => a.timestamp - b.timestamp
      || String(a.row[idField] || '').localeCompare(String(b.row[idField] || '')))
    .map(item => item.row);
}

function makeContext(raw, asOfDate) {
  if (!validDay(asOfDate)) throw new RangeError('asOfDate must be a valid YYYY-MM-DD calendar date.');
  const source = raw && typeof raw === 'object' ? raw : {};
  const cutoff = parseSourceTimestamp(asOfDate) + DAY_MS;
  const has = name => Array.isArray(source[name]);
  const quality = {
    complete: true, missingTables: REQUIRED_TABLES.filter(name => !has(name)),
    duplicatesRemoved: 0, duplicateCounts: {}, conflictingIds: {}, invalidDates: {},
    missingIds: {}, invalidNumbers: {}, danglingReferences: {}, rowCounts: {}, warnings: [],
  };
  const tables = {};
  for (const [name, field] of Object.entries(DATE_FIELDS)) {
    const eligible = [];
    for (const row of has(name) ? source[name] : []) {
      if (!row || typeof row !== 'object') { countIssue(quality, 'missingIds', name); continue; }
      const timestamp = parseSourceTimestamp(row[field]);
      if (timestamp === null) { countIssue(quality, 'invalidDates', name); continue; }
      if (timestamp < cutoff) eligible.push(row);
    }
    const idField = TABLE_KEYS[name] || 'effective_at';
    const copies = new Map();
    const conflicting = new Set();
    for (const row of eligible) {
      const id = key(row[idField]);
      if (!id) { countIssue(quality, 'missingIds', name); continue; }
      if (!copies.has(id)) copies.set(id, row);
      else if (canonical(copies.get(id)) === canonical(row)) countIssue(quality, 'duplicateCounts', name);
      else conflicting.add(id);
    }
    if (conflicting.size) quality.conflictingIds[name] = conflicting.size;
    tables[name] = [...copies.entries()].filter(([id]) => !conflicting.has(id)).map(([, row]) => row);
    quality.rowCounts[name] = { eligible: eligible.length, unique: tables[name].length };
  }
  quality.duplicatesRemoved = Object.values(quality.duplicateCounts).reduce((a, b) => a + b, 0);
  const event = has('Event') && source.Event[0] ? { ...source.Event[0] } : null;
  const people = new Map(tables.People.map(row => [row.person_id, row]));
  const external = new Set([...people.values()].filter(row => row.person_type === 'external').map(row => row.person_id));
  const campaignPeople = new Set([...external].filter(id => key(people.get(id).first_campaign_id)));
  const registrations = new Map();
  for (const row of tables.Registrations) {
    if (!people.has(row.person_id)) { countIssue(quality, 'danglingReferences', 'registrationsWithoutPerson'); continue; }
    registrations.set(row.registration_id, row);
  }
  const firstRegistration = new Map();
  const registrationsByPerson = new Map();
  for (const row of sortDated([...registrations.values()], 'registered_at', 'registration_id')) {
    if (!external.has(row.person_id)) continue;
    if (!firstRegistration.has(row.person_id)) firstRegistration.set(row.person_id, row);
    if (!registrationsByPerson.has(row.person_id)) registrationsByPerson.set(row.person_id, []);
    registrationsByPerson.get(row.person_id).push(row.registration_id);
  }
  const registered = new Set(firstRegistration.keys());
  const latestStates = new Map();
  for (const row of sortDated(tables['Registration History'], 'effective_at', 'history_id')) {
    const registration = registrations.get(row.registration_id);
    if (!registration) { countIssue(quality, 'danglingReferences', 'historyWithoutRegistration'); continue; }
    if (registration.person_id !== row.person_id) { countIssue(quality, 'danglingReferences', 'historyPersonMismatch'); continue; }
    latestStates.set(row.registration_id, row);
  }
  const statusSets = Object.fromEntries([...STATUSES, 'unknown'].map(status => [status, new Set()]));
  for (const [personId, registrationIds] of registrationsByPerson) {
    const statuses = registrationIds.map(id => latestStates.get(id)?.status);
    const chosen = STATUSES.find(status => statuses.includes(status)) || 'unknown';
    statusSets[chosen].add(personId);
  }
  const validAdmissions = [];
  for (const row of tables['Check-ins']) {
    if (!people.has(row.person_id)) { countIssue(quality, 'danglingReferences', 'checkinsWithoutPerson'); continue; }
    if (row.registration_id && !registrations.has(row.registration_id)) countIssue(quality, 'danglingReferences', 'checkinsWithoutRegistration');
    if (external.has(row.person_id) && row.result === 'admitted' && row.verification === 'verified') validAdmissions.push(row);
  }
  const firstAdmission = new Map();
  for (const row of sortDated(validAdmissions, 'occurred_at', 'event_id')) if (!firstAdmission.has(row.person_id)) firstAdmission.set(row.person_id, row);
  const attendees = new Set(firstAdmission.keys());
  const interactions = [];
  for (const row of tables['Interest and Engagement']) {
    if (!people.has(row.person_id)) { countIssue(quality, 'danglingReferences', 'interactionsWithoutPerson'); continue; }
    if (external.has(row.person_id)) interactions.push(row);
  }
  const eventOpens = parseSourceTimestamp(event?.event_starts_at);
  const eventCloses = parseSourceTimestamp(event?.event_ends_at);
  const phase = eventOpens === null || eventCloses === null ? 'unknown'
    : cutoff <= eventOpens ? 'pre-event' : cutoff <= eventCloses ? 'during-event' : 'post-event';
  const targetRows = sortDated(tables.Targets, 'effective_at', 'target_version');
  const target = targetRows.length ? { ...targetRows[targetRows.length - 1] } : null;
  const campaigns = new Map(tables.Campaigns.map(row => [row.campaign_id, row]));
  const seenCampaigns = new Map();
  for (const row of [...tables['Daily Marketing'], ...firstRegistration.values(), ...firstAdmission.values()]) {
    if (key(row.campaign_id)) seenCampaigns.set(row.campaign_id, row.campaign_name || row.campaign_id);
  }
  for (const id of external) {
    const row = people.get(id);
    if (key(row.first_campaign_id)) seenCampaigns.set(row.first_campaign_id, row.first_campaign_name || row.first_campaign_id);
  }
  for (const [id, name] of seenCampaigns) if (!campaigns.has(id)) {
    campaigns.set(id, { campaign_id: id, campaign_name: name, channel: null, owner_name: null, owner_id: null });
    countIssue(quality, 'danglingReferences', 'unknownCampaignIds');
  }
  let attributionMismatches = 0;
  for (const [id, row] of firstRegistration) if (key(row.campaign_id) !== key(people.get(id)?.first_campaign_id)) attributionMismatches++;
  for (const [id, row] of firstAdmission) if (key(row.campaign_id) !== key(firstRegistration.get(id)?.campaign_id ?? people.get(id)?.first_campaign_id)) attributionMismatches++;
  if (attributionMismatches) quality.warnings.push(`${attributionMismatches} source attribution relationships differ. Campaign conversion rates use matched cohorts, not unrelated totals.`);
  return { asOfDate, cutoff, has, event, target, phase, tables, quality, people, external, campaignPeople,
    registrations, firstRegistration, registered, latestStates, statusSets, validAdmissions, firstAdmission, attendees, interactions, campaigns };
}

function sumMetric(ctx, rows, field, allowNegative = false) {
  if (!ctx.has('Daily Marketing')) return null;
  let total = 0;
  let invalid = 0;
  for (const row of rows) {
    const value = number(row[field]);
    if (value === null || (!allowNegative && value < 0)) invalid++;
    else total += value;
  }
  if (invalid) {
    ctx.quality.invalidNumbers[field] = Math.max(ctx.quality.invalidNumbers[field] || 0, invalid);
    return null;
  }
  return total;
}

function engagementSummary(ctx, personScope = ctx.external, campaignId = undefined) {
  const groups = new Map();
  for (const row of ctx.interactions) {
    if (!personScope.has(row.person_id) || (campaignId !== undefined && row.campaign_id !== campaignId)) continue;
    if (!groups.has(row.event_type)) groups.set(row.event_type, { events: 0, ids: new Set() });
    const group = groups.get(row.event_type); group.events++; group.ids.add(row.person_id);
  }
  // Opt-outs apply to a person across campaigns; a different source does not undo them.
  const optedOut = new Set(ctx.interactions.filter(row => row.event_type === 'opted_out').map(row => row.person_id));
  const ids = type => groups.get(type)?.ids || new Set();
  const acquisitionScope = campaignId === undefined
    ? new Set([...personScope].filter(id => ctx.campaignPeople.has(id))) : personScope;
  const unregistered = difference(acquisitionScope, ctx.registered);
  const abandoned = difference(ids('registration_start'), ctx.registered);
  const available = ctx.has('People') && ctx.has('Interest and Engagement');
  const registrationAvailable = available && ctx.has('Registrations');
  return {
    identifiedRegistrationStarters: nullable(ids('registration_start').size, available),
    unregisteredPeople: nullable(unregistered.size, registrationAvailable),
    unregisteredNotOptedOut: nullable(difference(unregistered, optedOut).size, registrationAvailable),
    abandonedIdentifiedStarts: nullable(abandoned.size, registrationAvailable),
    recoverableIdentifiedStarts: nullable(difference(abandoned, optedOut).size, registrationAvailable),
    emailSent: nullable(ids('nurture_email_sent').size, available),
    emailOpened: nullable(ids('nurture_email_opened').size, available),
    emailClicked: nullable(ids('nurture_email_clicked').size, available),
    optedOutPeople: nullable(intersectSize(personScope, optedOut), available),
    byType: [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([eventType, group]) => ({ eventType, events: group.events, people: group.ids.size })),
    emailOpenRate: available ? safeDivide(intersectSize(ids('nurture_email_opened'), ids('nurture_email_sent')), ids('nurture_email_sent').size) : null,
    emailClickRate: available ? safeDivide(intersectSize(ids('nurture_email_clicked'), ids('nurture_email_sent')), ids('nurture_email_sent').size) : null,
    optOutRate: available ? safeDivide(intersectSize(optedOut, ids('nurture_email_sent')), ids('nurture_email_sent').size) : null,
  };
}

function campaignSummary(ctx, source) {
  const campaignId = source.campaign_id;
  const people = new Set([...ctx.external].filter(id => ctx.people.get(id).first_campaign_id === campaignId));
  const registered = new Set([...ctx.firstRegistration].filter(([, row]) => row.campaign_id === campaignId).map(([id]) => id));
  const attended = new Set([...ctx.firstAdmission].filter(([, row]) => row.campaign_id === campaignId).map(([id]) => id));
  const confirmed = new Set([...registered].filter(id => ctx.statusSets.confirmed.has(id)));
  const marketing = ctx.tables['Daily Marketing'].filter(row => row.campaign_id === campaignId);
  const spend = sumMetric(ctx, marketing, 'marketing_spend_inr', true);
  const knownPeople = ctx.has('People');
  const knownRegs = knownPeople && ctx.has('Registrations');
  const knownAttendance = knownPeople && ctx.has('Check-ins');
  const knownStatus = knownRegs && ctx.has('Registration History');
  const engagement = engagementSummary(ctx, people, campaignId);
  const result = {
    campaignId, name: source.campaign_name || campaignId, channel: source.channel || null,
    owner: source.owner_name || null, ownerId: source.owner_id || null,
    targetAudience: source.target_audience || null, objective: source.objective || null,
    plannedStartAt: source.planned_start_at || null, plannedEndAt: source.planned_end_at || null,
    identifiedPeople: nullable(people.size, knownPeople), registrations: nullable(registered.size, knownRegs),
    identifiedPeopleRegistered: nullable(intersectSize(people, ctx.registered), knownRegs),
    confirmed: nullable(confirmed.size, knownStatus),
    cancelled: nullable(intersectSize(registered, ctx.statusSets.cancelled), knownStatus),
    waitlisted: nullable(intersectSize(registered, ctx.statusSets.waitlisted), knownStatus),
    interested: nullable(intersectSize(registered, ctx.statusSets.interested), knownStatus),
    statusUnknown: nullable(intersectSize(registered, ctx.statusSets.unknown), knownRegs),
    attendees: nullable(attended.size, knownAttendance),
    registeredAttendees: nullable(intersectSize(registered, ctx.attendees), knownRegs && knownAttendance),
    confirmedAttendees: nullable(intersectSize(confirmed, ctx.attendees), knownStatus && knownAttendance),
    confirmedNoShows: nullable(difference(confirmed, ctx.attendees).size, knownStatus && knownAttendance && ctx.phase === 'post-event'),
    spend, impressions: sumMetric(ctx, marketing, 'impressions'), clicks: sumMetric(ctx, marketing, 'clicks'),
    reportedReachSum: sumMetric(ctx, marketing, 'reported_reach'), sessions: sumMetric(ctx, marketing, 'landing_page_sessions'),
    anonymousRegistrationStarts: sumMetric(ctx, marketing, 'registration_starts'),
    optOuts: engagement.optedOutPeople, unregisteredNotOptedOut: engagement.unregisteredNotOptedOut,
    recoverableIdentifiedStarts: engagement.recoverableIdentifiedStarts,
  };
  return { ...result,
    registrationRate: safeDivide(result.identifiedPeopleRegistered, result.identifiedPeople),
    attendanceRate: safeDivide(result.registeredAttendees, result.registrations),
    confirmedAttendanceRate: safeDivide(result.confirmedAttendees, result.confirmed),
    costPerRegistration: safeDivide(spend, result.registrations),
    costPerAttendee: safeDivide(spend, result.attendees),
    ctr: safeDivide(result.clicks, result.impressions),
  };
}

function makeTrend(ctx, campaignId = undefined) {
  const buckets = new Map();
  const bucket = timestamp => {
    const date = dayKey(timestamp);
    if (!buckets.has(date)) buckets.set(date, { date, identifiedExternalPeople: 0, campaignIdentifiedPeople: 0, registrations: 0, attendees: 0, spend: 0 });
    return buckets.get(date);
  };
  for (const id of ctx.external) {
    const row = ctx.people.get(id);
    if (campaignId !== undefined && row.first_campaign_id !== campaignId) continue;
    const day = bucket(parseSourceTimestamp(row.first_seen_at));
    day.identifiedExternalPeople++;
    if (key(row.first_campaign_id)) day.campaignIdentifiedPeople++;
  }
  for (const row of ctx.firstRegistration.values()) {
    if (campaignId !== undefined && row.campaign_id !== campaignId) continue;
    bucket(parseSourceTimestamp(row.registered_at)).registrations++;
  }
  for (const row of ctx.firstAdmission.values()) {
    if (campaignId !== undefined && row.campaign_id !== campaignId) continue;
    bucket(parseSourceTimestamp(row.occurred_at)).attendees++;
  }
  for (const row of ctx.tables['Daily Marketing']) {
    if (campaignId !== undefined && row.campaign_id !== campaignId) continue;
    const day = bucket(parseSourceTimestamp(row.activity_date));
    const amount = number(row.marketing_spend_inr);
    day.spend = amount === null || day.spend === null ? null : day.spend + amount;
  }
  const observedDays = [...buckets.keys()].sort();
  const declaredStart = parseSourceTimestamp(ctx.event?.history_start);
  const declaredEnd = parseSourceTimestamp(ctx.event?.history_end);
  const start = [declaredStart === null ? null : dayKey(declaredStart), observedDays[0]].filter(Boolean).sort()[0];
  const lastObserved = observedDays.at(-1);
  const knownEnd = [declaredEnd === null ? null : dayKey(declaredEnd), lastObserved].filter(Boolean).sort().at(-1);
  const end = knownEnd && knownEnd < ctx.asOfDate ? knownEnd : ctx.asOfDate;
  if (!start || start > end) return [];
  const running = { identifiedExternalPeople: 0, campaignIdentifiedPeople: 0, registrations: 0, attendees: 0, spend: 0 };
  const result = [];
  for (let timestamp = Date.parse(`${start}T00:00:00Z`); timestamp <= Date.parse(`${end}T00:00:00Z`); timestamp += DAY_MS) {
    const date = new Date(timestamp).toISOString().slice(0, 10);
    const daily = buckets.get(date) || { identifiedExternalPeople: 0, campaignIdentifiedPeople: 0, registrations: 0, attendees: 0, spend: 0 };
    for (const field of Object.keys(running)) running[field] = running[field] === null || daily[field] === null ? null : running[field] + daily[field];
    result.push({ date,
      identifiedExternalPeople: nullable(running.identifiedExternalPeople, ctx.has('People')),
      campaignIdentifiedPeople: nullable(running.campaignIdentifiedPeople, ctx.has('People')),
      registrations: nullable(running.registrations, ctx.has('People') && ctx.has('Registrations')),
      attendees: nullable(running.attendees, ctx.has('People') && ctx.has('Check-ins')),
      spend: nullable(running.spend, ctx.has('Daily Marketing')),
      dailySpend: nullable(daily.spend, ctx.has('Daily Marketing')),
      dailyRegistrations: nullable(daily.registrations, ctx.has('People') && ctx.has('Registrations')),
      dailyAttendees: nullable(daily.attendees, ctx.has('People') && ctx.has('Check-ins')),
    });
  }
  return result;
}

function makeInsights(snapshot) {
  const { totals, rates, campaigns, engagement, phase, target, dataQuality } = snapshot;
  const result = [];
  const add = (id, kind, severity, title, body, suggestedAction, campaignId = null, evidence = []) => result.push({ id, kind, severity, title, body, suggestedAction, campaignId, evidence });
  if (phase === 'post-event' && totals.attendees !== null && number(target?.unique_external_visitors_goal) !== null) {
    const gap = target.unique_external_visitors_goal - totals.attendees;
    add('attendance-goal', 'performance', gap > 0 ? 'warning' : 'success', gap > 0 ? 'Attendance finished below the active goal' : 'Attendance reached the active goal',
      `${totals.attendees.toLocaleString('en-IN')} unique external visitors against a goal of ${Number(target.unique_external_visitors_goal).toLocaleString('en-IN')}. ${totals.unregisteredAttendees ?? 'Unknown'} visitors had no registration.`,
      'Use distinct people and the target version effective on the selected date.', null,
      [{ label: 'Unique external attendees', value: totals.attendees, unit: 'people' }, { label: 'Attendance goal', value: number(target.unique_external_visitors_goal), unit: 'people' }]);
  }
  if (phase === 'post-event') {
    const ranked = campaigns.filter(row => row.costPerAttendee !== null && row.attendees > 0).sort((a, b) => a.costPerAttendee - b.costPerAttendee);
    const best = ranked[0]; const worst = ranked.at(-1);
    if (best && worst) add('channel-efficiency', 'performance', 'info', `${best.name} has the lowest observed attendee cost`,
      `INR ${best.costPerAttendee.toFixed(2)} per attributed attendee, compared with INR ${worst.costPerAttendee.toFixed(2)} for ${worst.name}. These are historical averages.`,
      'Test a small budget reallocation and verify incremental attendance and channel capacity before scaling.', best.campaignId,
      [{ label: 'Lowest historical attendee cost', value: best.costPerAttendee, unit: 'INR/person' }, { label: 'Highest historical attendee cost', value: worst.costPerAttendee, unit: 'INR/person' }]);
    if (totals.confirmedNoShows > 0) add('confirmed-no-shows', 'opportunity', 'warning', 'Confirmed registrations did not all become visits',
      `${totals.confirmedNoShows.toLocaleString('en-IN')} confirmed external registrants have no qualifying admission. The records do not explain their reasons.`,
      'Investigate reasons and test attendance interventions with an eligible, consented cohort; do not claim a causal explanation from these records.', null,
      [{ label: 'Confirmed registrants without a visit', value: totals.confirmedNoShows, unit: 'people' }]);
  }
  if (engagement.abandonedIdentifiedStarts > 0) add('form-start-follow-up', 'opportunity', 'info', 'An identified form-start cohort needs follow-up review',
    `${engagement.abandonedIdentifiedStarts} identified form starters did not register; ${engagement.recoverableIdentifiedStarts} have no recorded opt-out. Anonymous form starts are a separate measure.`,
    'Check consent and investigate form friction. An absence of an opt-out does not establish permission to contact.', null,
    [{ label: 'Unregistered identified starters', value: engagement.abandonedIdentifiedStarts, unit: 'people' }, { label: 'Without a recorded opt-out', value: engagement.recoverableIdentifiedStarts, unit: 'people' }]);
  if (rates.budgetUsed !== null && rates.budgetUsed > 1) add('budget-overrun', 'performance', 'warning', 'Posted spend exceeds the active budget',
    `Net posted spend is INR ${totals.spend.toLocaleString('en-IN')}, above the approved INR ${Number(target.marketing_budget_inr).toLocaleString('en-IN')}.`,
    'Review commitments and credits, and change campaign allocations or the approved plan explicitly.');
  if (!dataQuality.complete) add('data-quality', 'quality', 'warning', 'Some source data needs review', dataQuality.warnings.join(' '),
    'Resolve missing or ambiguous source records before interpreting affected metrics.');
  if (phase === 'pre-event') add('pre-event', 'coverage', 'info', 'Attendance has not started yet',
    'This historical view has no future event outcomes. Acquisition and confirmation measures are available; event-day attendance is not a forecast.',
    'Use explicit, documented scenario assumptions for a projected outcome.');
  return result;
}

function snapshotFromContext(ctx) {
  const knownPeople = ctx.has('People');
  const knownRegs = knownPeople && ctx.has('Registrations');
  const knownAttendance = knownPeople && ctx.has('Check-ins');
  const knownStatus = knownRegs && ctx.has('Registration History');
  const marketing = ctx.tables['Daily Marketing'];
  const spend = sumMetric(ctx, marketing, 'marketing_spend_inr', true);
  const engagement = engagementSummary(ctx);
  const attributed = new Set([...ctx.firstAdmission].filter(([, row]) => key(row.campaign_id)).map(([id]) => id));
  const credits = sumMetric(ctx, marketing.filter(row => number(row.marketing_spend_inr) !== null && number(row.marketing_spend_inr) < 0), 'marketing_spend_inr', true);
  const totals = {
    identifiedExternalPeople: nullable(ctx.external.size, knownPeople), campaignIdentifiedPeople: nullable(ctx.campaignPeople.size, knownPeople),
    registrations: nullable(ctx.registered.size, knownRegs),
    confirmed: nullable(ctx.statusSets.confirmed.size, knownStatus), cancelled: nullable(ctx.statusSets.cancelled.size, knownStatus),
    waitlisted: nullable(ctx.statusSets.waitlisted.size, knownStatus), interested: nullable(ctx.statusSets.interested.size, knownStatus),
    statusUnknown: nullable(ctx.statusSets.unknown.size, knownRegs),
    attendees: nullable(ctx.attendees.size, knownAttendance),
    registeredAttendees: nullable(intersectSize(ctx.registered, ctx.attendees), knownRegs && knownAttendance),
    confirmedAttendees: nullable(intersectSize(ctx.statusSets.confirmed, ctx.attendees), knownStatus && knownAttendance),
    unregisteredAttendees: nullable(difference(ctx.attendees, ctx.registered).size, knownRegs && knownAttendance),
    attributedAttendees: nullable(attributed.size, knownAttendance), unattributedAttendees: nullable(difference(ctx.attendees, attributed).size, knownAttendance),
    verifiedAdmissions: nullable(ctx.validAdmissions.length, knownAttendance),
    confirmedNoShows: nullable(difference(ctx.statusSets.confirmed, ctx.attendees).size, knownStatus && knownAttendance && ctx.phase === 'post-event'),
    spend, credits: credits === null ? null : Math.abs(credits),
    grossSpend: spend === null || credits === null ? null : spend - credits,
    impressions: sumMetric(ctx, marketing, 'impressions'), clicks: sumMetric(ctx, marketing, 'clicks'),
    reportedReachSum: sumMetric(ctx, marketing, 'reported_reach'), sessions: sumMetric(ctx, marketing, 'landing_page_sessions'),
    anonymousRegistrationStarts: sumMetric(ctx, marketing, 'registration_starts'),
  };
  const rates = {
    registrationRate: safeDivide(nullable(intersectSize(ctx.campaignPeople, ctx.registered), knownRegs), totals.campaignIdentifiedPeople),
    attendanceRate: safeDivide(totals.registeredAttendees, totals.registrations),
    confirmedAttendanceRate: safeDivide(totals.confirmedAttendees, totals.confirmed),
    identifiedAttendanceRate: safeDivide(nullable(intersectSize(ctx.campaignPeople, ctx.attendees), knownPeople && knownAttendance), totals.campaignIdentifiedPeople),
    costPerRegistration: safeDivide(spend, totals.registrations), costPerAttendee: safeDivide(spend, totals.attendees),
    costPerAttributedAttendee: safeDivide(spend, totals.attributedAttendees),
    ctr: safeDivide(totals.clicks, totals.impressions), sessionToStartRate: safeDivide(totals.anonymousRegistrationStarts, totals.sessions),
    emailOpenRate: engagement.emailOpenRate, emailClickRate: engagement.emailClickRate, optOutRate: engagement.optOutRate,
    attendanceGoalProgress: safeDivide(totals.attendees, number(ctx.target?.unique_external_visitors_goal)),
    registrationGoalProgress: safeDivide(totals.registrations, number(ctx.target?.registration_goal)),
    identifiedGoalProgress: safeDivide(totals.identifiedExternalPeople, number(ctx.target?.identified_external_people_goal)),
    budgetUsed: safeDivide(spend, number(ctx.target?.marketing_budget_inr)),
  };
  const campaigns = [...ctx.campaigns.values()].sort((a, b) => a.campaign_id.localeCompare(b.campaign_id)).map(row => campaignSummary(ctx, row));
  const quality = ctx.quality;
  for (const [category, label] of [ ['conflictingIds', 'Conflicting stable IDs excluded'], ['invalidDates', 'Rows with invalid dates excluded'], ['missingIds', 'Rows with missing IDs excluded'], ['invalidNumbers', 'Invalid numeric values'], ['danglingReferences', 'Unresolved source relationships'] ]) {
    const count = Object.values(quality[category]).reduce((a, b) => a + b, 0);
    if (count) quality.warnings.push(`${label}: ${count}.`);
  }
  if (quality.missingTables.length) quality.warnings.push(`Missing source tables: ${quality.missingTables.join(', ')}. Dependent measures are unknown.`);
  quality.complete = !quality.missingTables.length && ['conflictingIds', 'invalidDates', 'missingIds', 'invalidNumbers', 'danglingReferences'].every(category => Object.values(quality[category]).every(count => count === 0));
  if (quality.duplicatesRemoved) quality.warnings.push(`${quality.duplicatesRemoved} identical import copies were counted once.`);
  const start = parseSourceTimestamp(ctx.event?.history_start); const end = parseSourceTimestamp(ctx.event?.history_end);
  const snapshot = {
    schemaVersion: 1, asOfDate: ctx.asOfDate, timezone: TIMEZONE, cutoffExclusive: new Date(ctx.cutoff).toISOString(),
    event: ctx.event, target: ctx.target, phase: ctx.phase, synthetic: ctx.event?.fictional === true,
    coverage: { startDate: start === null ? null : dayKey(start), endDate: end === null ? null : dayKey(end), beyondSourceRange: end !== null && ctx.asOfDate > dayKey(end) },
    totals, rates, campaigns, trend: makeTrend(ctx), engagement, dataQuality: quality,
    definitions: METRIC_DEFINITIONS.map(row => ({ ...row, sources: [...row.sources] })),
    insights: [],
  };
  snapshot.insights = makeInsights(snapshot);
  return snapshot;
}

/** Recomputes from the supplied records on every call; never mutates the source. */
export function getSnapshot(raw, asOfDate = DEFAULT_AS_OF) {
  return snapshotFromContext(makeContext(raw, asOfDate));
}

/** Returns null for an unknown campaign, rather than inventing a zero-result one. */
export function getCampaignDetail(raw, campaignId, asOfDate = DEFAULT_AS_OF) {
  const ctx = makeContext(raw, asOfDate);
  const source = ctx.campaigns.get(campaignId);
  if (!source) return null;
  const scope = new Set([...ctx.external].filter(id => ctx.people.get(id).first_campaign_id === campaignId));
  return { ...campaignSummary(ctx, source), asOfDate, timezone: TIMEZONE,
    trend: makeTrend(ctx, campaignId), engagement: engagementSummary(ctx, scope, campaignId),
    sources: ['Campaigns', 'People', 'Registrations', 'Registration History', 'Check-ins', 'Daily Marketing', 'Interest and Engagement'] };
}

/** Scenario arithmetic only. Every growth driver must be an explicit input. */
export function projectScenario(snapshot, assumptions = {}) {
  const required = ['identifiedPeople', 'registrationRate', 'attendanceRate', 'walkIns', 'budget'];
  const missing = required.filter(field => number(assumptions[field]) === null);
  const inputs = Object.fromEntries(required.map(field => [field, number(assumptions[field])]));
  const invalid = required.filter(field => inputs[field] !== null && inputs[field] < 0);
  for (const field of ['registrationRate', 'attendanceRate']) if (inputs[field] !== null && inputs[field] > 1) invalid.push(field);
  const capacity = assumptions.capacity == null ? null : number(assumptions.capacity);
  if (assumptions.capacity != null && (capacity === null || capacity < 0)) invalid.push('capacity');
  const base = { status: missing.length ? 'incomplete' : invalid.length ? 'invalid' : 'ready',
    asOfDate: snapshot?.asOfDate || null, assumptions: { ...inputs, capacity }, missing, invalid: [...new Set(invalid)],
    warnings: ['Conversion rates, audience size, walk-ins, and budget are explicit scenario assumptions, not a validated causal forecast.'],
    registrations: null, registeredAttendees: null, unconstrainedAttendees: null, attendees: null, capacityBinding: null,
    costPerAttendee: null, costPerRegisteredAttendee: null, comparison: null };
  if (capacity === null) base.warnings.push('Venue capacity is unspecified; physical feasibility has not been established.');
  if (base.status !== 'ready') return base;
  const registrations = inputs.identifiedPeople * inputs.registrationRate;
  const registeredAttendees = registrations * inputs.attendanceRate;
  const unconstrainedAttendees = registeredAttendees + inputs.walkIns;
  const attendees = capacity === null ? unconstrainedAttendees : Math.min(capacity, unconstrainedAttendees);
  const historicalCpa = snapshot?.rates?.costPerAttributedAttendee ?? null;
  const projectedAttributedCpa = safeDivide(inputs.budget, registeredAttendees);
  const cpaRatio = safeDivide(projectedAttributedCpa, historicalCpa);
  if (capacity !== null && capacity < unconstrainedAttendees) base.warnings.push('Capacity limits total attendance. Registration and walk-in components describe unconstrained demand; allocation of the limited places is unspecified.');
  return { ...base, registrations, registeredAttendees, unconstrainedAttendees, attendees,
    capacityBinding: capacity === null ? null : capacity < unconstrainedAttendees,
    costPerAttendee: safeDivide(inputs.budget, attendees), costPerRegisteredAttendee: capacity !== null && capacity < unconstrainedAttendees ? null : projectedAttributedCpa,
    comparison: {
      historicalAttendees: snapshot?.totals?.attendees ?? null,
      historicalAttendanceRate: snapshot?.phase === 'post-event' ? snapshot?.rates?.attendanceRate ?? null : null,
      historicalSpend: snapshot?.totals?.spend ?? null,
      historicalCostPerAttributedAttendee: historicalCpa,
      requiredAttributedCpaChange: cpaRatio === null ? null : cpaRatio - 1,
    } };
}
