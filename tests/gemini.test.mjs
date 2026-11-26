import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getSnapshot } from '../src/analytics.mjs';
import { runGeminiAnalysis } from '../src/gemini-assistant.mjs';
import { DEFAULT_GEMINI_MODEL, geminiKey, geminiSettings } from '../src/gemini-config.mjs';

const raw = JSON.parse(readFileSync(new URL('../public/data/source-data.json', import.meta.url), 'utf8'));
const apiKey = 'test-gemini-credential-not-real';
const state = {
  campaignSettings: raw.Campaigns.map(row => ({ campaignId: row.campaign_id, owner: row.owner_name, budget: 0 })),
  initiatives: [], tasks: [], scenarios: { budget: 300000, reserve: 20000 },
};
const context = (asOf = '2025-04-20') => ({
  raw, state: structuredClone(state), snapshot: getSnapshot(raw, asOf),
  asOf, revision: 7, message: 'Which campaign is most efficient?', apiKey,
});
const content = parts => ({ role: 'model', parts });
const response = (parts, finishReason = 'STOP') => Response.json({ candidates: [{ finishReason, content: content(parts) }] });
const ready = () => response([{ text: 'The current evidence is ready.' }]);
const answer = changes => ({
  content: 'The source records 2,050 unique external attendees.',
  evidence: ['Check-ins: admitted and verified; distinct external person_id.'],
  proposedAction: null, ...changes,
});
const final = changes => response([{ text: JSON.stringify(answer(changes)) }]);
const call = (name, args, id) => ({ functionCall: { name, args, ...(id ? { id } : {}) } });
const attendance = asOf => ({
  table: 'Check-ins', ...(asOf ? { asOf } : {}), externalOnly: true,
  filters: [{ field: 'result', op: 'eq', value: 'admitted' }, { field: 'verification', op: 'eq', value: 'verified' }],
  aggregate: { op: 'count_distinct', field: 'person_id' },
});
function transport(sequence) {
  const requests = [];
  return {
    requests,
    fetchImpl: async (url, init) => {
      requests.push({ url, headers: init.headers, body: JSON.parse(init.body), signal: init.signal });
      assert.ok(sequence.length, 'Provider request budget exceeded the mock sequence.');
      const next = sequence.shift();
      return typeof next === 'function' ? next(url, init) : next;
    },
  };
}
const toolResponses = request => request.body.contents.filter(item => item.parts.some(part => part.functionResponse)).flatMap(item => item.parts).map(part => part.functionResponse);

test('Gemini stays disconnected without a key and local QA suppresses inherited credentials', async () => {
  const mock = transport([]);
  const result = await runGeminiAnalysis({ ...context(), apiKey: '', fetchImpl: mock.fetchImpl });
  assert.equal(result.mode, 'data');
  assert.equal(result.revision, 7);
  assert.equal(mock.requests.length, 0);
  const local = { NODE_ENV: 'development', CAMPUSFEST_LOCAL_PREVIEW: 'true', GEMINI_API_KEY: apiKey };
  assert.equal(geminiKey(local), undefined);
  assert.equal(geminiSettings(local).enabled, false);
  assert.equal(geminiKey({ GEMINI_API_KEY: '  ' }), undefined);
  assert.equal(geminiKey({ GEMINI_API_KEY: apiKey }), apiKey);
  assert.deepEqual(geminiSettings({ GEMINI_API_KEY: apiKey }), { enabled: true, provider: 'Google Gemini', model: DEFAULT_GEMINI_MODEL });
  assert.equal(JSON.stringify(geminiSettings({ GEMINI_API_KEY: apiKey })).includes(apiKey), false);
});

test('Gemini uses native header authentication, current context and constrained final output', async () => {
  const mock = transport([ready(), final()]);
  const result = await runGeminiAnalysis({
    ...context(), fetchImpl: mock.fetchImpl,
    history: [
      { role: 'assistant', content: 'Clipped earlier answer.' },
      { role: 'user', content: 'Tell me about attendance.' },
      { role: 'user', content: 'Use the selected snapshot.' },
      { role: 'assistant', content: 'We can inspect the selected snapshot.' },
      { role: 'assistant', content: 'Current data is available.' },
    ],
  });
  assert.equal(result.mode, 'ai');
  assert.equal(result.provider, 'Google Gemini');
  assert.equal(result.model, 'gemini-3.5-flash-lite');
  assert.equal(mock.requests.length, 2);
  const first = mock.requests[0];
  assert.equal(first.url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');
  assert.equal(first.headers['x-goog-api-key'], apiKey);
  assert.equal(first.url.includes(apiKey), false);
  assert.equal(JSON.stringify(first.body).includes(apiKey), false);
  assert.deepEqual(first.body.contents.map(item => item.role), ['user', 'model', 'user']);
  assert.equal(first.body.contents[0].parts.length, 2);
  assert.equal(first.body.contents[1].parts.length, 2);
  assert.equal(JSON.stringify(first.body.contents).includes('Clipped earlier answer'), false);
  assert.match(first.body.systemInstruction.parts[0].text, /workspace revision is 7/);
  assert.match(first.body.systemInstruction.parts[0].text, /never saved until the user clicks Confirm/i);
  assert.deepEqual(first.body.tools[0].functionDeclarations.map(item => item.name), ['get_snapshot', 'get_campaign_detail', 'query_records', 'calculate']);
  assert.ok(first.body.tools[0].functionDeclarations.every(item => item.parametersJsonSchema));
  assert.equal(mock.requests[1].body.tools, undefined);
  const format = mock.requests[1].body.generationConfig.responseFormat.text;
  assert.equal(format.mimeType, 'APPLICATION_JSON');
  assert.deepEqual(format.schema.required, ['content', 'evidence', 'proposedAction']);
  assert.ok(result.evidence.some(item => item.includes('workspace revision 7 at 2025-04-20')));
});

test('Gemini tool rounds preserve thought signatures and IDs while using exact current-data arithmetic', async () => {
  const firstParts = [{ text: 'Inspect the source.', thought: true }, { ...call('query_records', attendance('2025-04-20'), 'query-1'), thoughtSignature: 'opaque-signature-one' }];
  const secondParts = [{ ...call('calculate', { operation: 'divide', values: [2050, 2800] }, 'math-1'), thoughtSignature: 'opaque-signature-two' }];
  const mock = transport([response(firstParts), response(secondParts), final()]);
  const result = await runGeminiAnalysis({ ...context(), fetchImpl: mock.fetchImpl });
  assert.equal(result.mode, 'ai');
  assert.equal(mock.requests.length, 3);
  assert.deepEqual(mock.requests[1].body.contents[1], content(firstParts));
  assert.deepEqual(mock.requests[2].body.contents[3], content(secondParts));
  const replies = toolResponses(mock.requests[2]);
  assert.equal(replies[0].id, 'query-1');
  assert.equal(replies[0].response.result.value, 2050);
  assert.equal(replies[1].id, 'math-1');
  assert.equal(replies[1].response.result.result, 2050 / 2800);
  assert.ok(mock.requests[2].body.contents.filter(item => item.parts.some(part => part.functionResponse)).every(item => item.role === 'user'));
  assert.ok(result.evidence.some(item => item.startsWith('query_records:')));
  assert.ok(result.evidence.some(item => item.startsWith('calculate:')));
  for (const request of mock.requests) {
    const roles = request.body.contents.map(item => item.role);
    assert.equal(roles[0], 'user');
    assert.equal(roles.at(-1), 'user');
    assert.ok(roles.every((role, index) => index === 0 || role !== roles[index - 1]));
  }
  assert.match(mock.requests[2].body.systemInstruction.parts.at(-1).text, /final answer now/);
});

test('Gemini rejects future dates for every source tool before returning any later records', async () => {
  const mock = transport([response([
    call('get_snapshot', { asOf: '2025-04-20' }),
    call('get_campaign_detail', { campaignId: 'C04', asOf: '2025-04-20' }),
    call('query_records', attendance('2025-04-20')),
  ]), ready(), final({ content: 'Change the selected date to inspect later outcomes.' })]);
  const result = await runGeminiAnalysis({ ...context('2025-04-11'), fetchImpl: mock.fetchImpl });
  assert.equal(result.mode, 'ai');
  const replies = toolResponses(mock.requests[1]);
  assert.equal(replies.length, 3);
  for (const reply of replies) {
    assert.match(reply.response.error, /snapshot ends on 2025-04-11/);
    assert.equal(reply.response.result, undefined);
  }
  assert.equal(result.evidence.some(item => item.startsWith('query_records:')), false);
});

test('Gemini rejects invalid calendar/types and uses the selected date when a query omits it', async () => {
  const mock = transport([response([
    call('get_snapshot', { asOf: '2025-02-30' }),
    call('query_records', { ...attendance(), asOf: 20250420 }),
    call('query_records', attendance()),
    call('query_records', attendance('2025-04-10')),
  ]), ready(), final()]);
  const result = await runGeminiAnalysis({ ...context('2025-04-11'), fetchImpl: mock.fetchImpl });
  assert.equal(result.mode, 'ai');
  const replies = toolResponses(mock.requests[1]);
  assert.match(replies[0].response.error, /real calendar date/);
  assert.match(replies[1].response.error, /real calendar date/);
  assert.equal(replies[2].response.result.asOf, '2025-04-11');
  assert.equal(replies[2].response.result.value, 0);
  assert.equal(replies[3].response.result.asOf, '2025-04-10');
});

test('Gemini rejects mutation tools and malformed queries without changing workspace or source', async () => {
  const input = context();
  const before = JSON.stringify({ state: input.state, raw });
  const mock = transport([response([
    call('create_task', { title: 'Save without confirmation' }),
    call('query_records', { ...attendance(), externalOnly: 'false' }),
    call('query_records', { ...attendance(), limit: 500 }),
    call('calculate', { operation: 'divide', values: [2050, '2800'] }),
  ]), ready(), final()]);
  const result = await runGeminiAnalysis({ ...input, fetchImpl: mock.fetchImpl });
  assert.equal(result.mode, 'ai');
  assert.ok(toolResponses(mock.requests[1]).every(reply => typeof reply.response.error === 'string' && !reply.response.result));
  assert.equal(JSON.stringify({ state: input.state, raw }), before);
});

test('Gemini only returns a validated task proposal and drops unknown model fields', async () => {
  const input = context();
  const task = { title: ' Review conversion ', description: 'Inspect source evidence.', campaignId: 'C04', owner: 'Meera Iyer', dueDate: '2027-01-10', status: 'todo', confirmed: true, id: 'injected-id' };
  const mock = transport([ready(), final({ proposedAction: { type: 'create_task', task }, mode: 'data', revision: 999, saved: true, redirect: 'https://example.invalid' })]);
  const result = await runGeminiAnalysis({ ...input, fetchImpl: mock.fetchImpl });
  assert.equal(result.mode, 'ai');
  assert.equal(result.revision, 7);
  assert.equal(result.saved, undefined);
  assert.equal(result.redirect, undefined);
  assert.deepEqual(result.proposedAction.task, { title: 'Review conversion', description: task.description, campaignId: 'C04', owner: task.owner, dueDate: task.dueDate, status: 'todo' });
  assert.deepEqual(input.state.tasks, []);
});

test('Gemini invalid task dates/actions/status are omitted and cannot enable a save', async () => {
  const task = { title: 'Review conversion', description: '', campaignId: 'C04', owner: 'Meera Iyer', dueDate: '2027-01-10', status: 'todo' };
  for (const proposedAction of [
    { type: 'delete_task', task },
    { type: 'create_task', task: { ...task, dueDate: '2027-02-30' } },
    { type: 'create_task', task: { ...task, status: 'done' } },
    { type: 'create_task', task: { ...task, title: 'x'.repeat(181) } },
  ]) {
    const input = context();
    const mock = transport([ready(), final({ proposedAction })]);
    const result = await runGeminiAnalysis({ ...input, fetchImpl: mock.fetchImpl });
    assert.equal(result.mode, 'ai');
    assert.equal(result.proposedAction, null);
    assert.match(result.notice, /invalid task suggestion/);
    assert.deepEqual(input.state.tasks, []);
  }
});

test('Gemini malformed JSON, evidence and oversized answers use labelled calculated fallback', async () => {
  const fence = String.fromCharCode(96).repeat(3);
  for (const text of [
    'This is not JSON.',
    fence + 'json\n' + JSON.stringify(answer()) + '\n' + fence,
    JSON.stringify(answer({ content: 'x'.repeat(20001) })),
    JSON.stringify(answer({ evidence: 'Unvalidated evidence' })),
    JSON.stringify(answer({ evidence: [{}] })),
    JSON.stringify({ content: 'Missing required fields' }),
  ]) {
    const mock = transport([ready(), response([{ text }])]);
    const result = await runGeminiAnalysis({ ...context(), fetchImpl: mock.fetchImpl });
    assert.equal(result.mode, 'data');
    assert.match(result.notice, /could not be validated/);
    assert.equal(result.model, undefined);
  }
});

test('Gemini blocked, truncated and malformed candidate responses cannot be AI success', async () => {
  for (const failed of [
    response([{ text: JSON.stringify(answer()) }], 'MAX_TOKENS'),
    response([{ text: JSON.stringify(answer()) }], 'SAFETY'),
    Response.json({ promptFeedback: { blockReason: 'SAFETY' } }),
    Response.json({ candidates: [{ content: content([{ text: JSON.stringify(answer()) }]) }] }),
    Response.json({ candidates: [{ finishReason: 'STOP', content: { role: 'model', parts: [null] } }] }),
    new Response('invalid response JSON', { status: 200 }),
  ]) {
    const mock = transport([failed]);
    const result = await runGeminiAnalysis({ ...context(), fetchImpl: mock.fetchImpl });
    assert.equal(result.mode, 'data');
    assert.match(result.notice, /could not be validated/);
    assert.equal(mock.requests.length, 1);
  }
});

test('Gemini quota/access/server errors fall back without retrying, exposing payloads or switching providers', async () => {
  for (const [status, message] of [[429, /rate or usage/], [401, /credential/], [403, /project access/], [404, /model is unavailable/], [503, /could not complete/]]) {
    const mock = transport([Response.json({ error: { message: 'Sensitive provider payload: ' + apiKey } }, { status })]);
    const result = await runGeminiAnalysis({ ...context(), fetchImpl: mock.fetchImpl });
    assert.equal(result.mode, 'data');
    assert.match(result.notice, message);
    assert.equal(mock.requests.length, 1);
    assert.equal(JSON.stringify(result).includes(apiKey), false);
    assert.equal(JSON.stringify(result).includes('Sensitive provider payload'), false);
  }
});

test('Gemini timeout and network failures return current-data fallback rather than failed chat', async () => {
  for (const failure of [new DOMException('test timeout', 'TimeoutError'), new TypeError('test network error with ' + apiKey)]) {
    const mock = transport([() => { throw failure; }]);
    const result = await runGeminiAnalysis({ ...context(), fetchImpl: mock.fetchImpl });
    assert.equal(result.mode, 'data');
    assert.match(result.notice, failure.name === 'TimeoutError' ? /time limit/ : /could not complete/);
    assert.equal(JSON.stringify(result).includes(apiKey), false);
  }
  const mock = transport([]);
  const result = await runGeminiAnalysis({ ...context(), fetchImpl: mock.fetchImpl, totalTimeoutMs: 0 });
  assert.equal(result.mode, 'data');
  assert.match(result.notice, /time limit/);
  assert.equal(mock.requests.length, 0);
});

test('Gemini overall and per-request timeouts abort pending transport', async () => {
  let observedSignal;
  const keepAlive = setTimeout(() => {}, 1000);
  try {
    const result = await runGeminiAnalysis({
      ...context(), requestTimeoutMs: 5, totalTimeoutMs: 50,
      fetchImpl: async (_url, init) => {
        observedSignal = init.signal;
        return new Promise((_resolve, reject) => {
          if (init.signal.aborted) reject(init.signal.reason);
          else init.signal.addEventListener('abort', () => reject(init.signal.reason), { once: true });
        });
      },
    });
    assert.equal(observedSignal.aborted, true);
    assert.equal(result.mode, 'data');
    assert.match(result.notice, /time limit/);
  } finally { clearTimeout(keepAlive); }
});

test('Gemini tool-call and final-response limits prevent unbounded analysis', async () => {
  const tooMany = transport([response(Array.from({ length: 9 }, () => call('calculate', { operation: 'add', values: [1, 2] })))]);
  const excess = await runGeminiAnalysis({ ...context(), fetchImpl: tooMany.fetchImpl });
  assert.equal(excess.mode, 'data');
  assert.match(excess.notice, /analysis limit/);
  assert.equal(tooMany.requests.length, 1);
  const loop = transport([
    response([call('calculate', { operation: 'add', values: [1, 2] })]),
    response([call('calculate', { operation: 'add', values: [3, 4] })]),
    response([call('calculate', { operation: 'add', values: [7, 8] })]),
  ]);
  const limited = await runGeminiAnalysis({ ...context(), fetchImpl: loop.fetchImpl });
  assert.equal(limited.mode, 'data');
  assert.equal(loop.requests.length, 3);
  assert.equal(loop.requests[2].body.tools, undefined);
});

test('Gemini model configuration cannot inject an endpoint or silently use another provider', async () => {
  for (const model of ['../other-model?key=secret', 'https://other.example/model', 'gpt-4.1-mini']) {
    const mock = transport([]);
    const result = await runGeminiAnalysis({ ...context(), model, fetchImpl: mock.fetchImpl });
    assert.equal(result.mode, 'data');
    assert.match(result.notice, /model is unavailable/);
    assert.equal(mock.requests.length, 0);
  }
});
