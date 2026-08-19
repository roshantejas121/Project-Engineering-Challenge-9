const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server');
const { statements } = require('../db');

let server;
let baseUrl;

function payload(topic = 'Integration testing') {
  return {
    topic,
    duration_minutes: 35,
    focus_score: 4,
    studied_on: '2026-08-19',
    notes: 'Verified the full CRUD path.'
  };
}

test.before(async () => {
  statements.list.all().forEach((session) => statements.remove.run(session.id));
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  statements.list.all().forEach((session) => statements.remove.run(session.id));
  await new Promise((resolve) => server.close(resolve));
});

async function api(path, options) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = response.status === 204 ? null : await response.json();
  return { response, body };
}

test('health check reports a running service', async () => {
  const { response, body } = await api('/health');
  assert.equal(response.status, 200);
  assert.equal(body.status, 'ok');
});

test('CRUD flow persists and changes one study session', async () => {
  const create = await api('/sessions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload())
  });
  assert.equal(create.response.status, 201);
  assert.equal(create.body.topic, 'Integration testing');
  const id = create.body.id;

  const read = await api('/sessions');
  assert.equal(read.response.status, 200);
  assert.equal(read.body.length, 1);
  assert.equal(read.body[0].duration_minutes, 35);

  const update = await api(`/sessions/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...payload(), topic: 'Updated integration testing', focus_score: 5 })
  });
  assert.equal(update.response.status, 200);
  assert.equal(update.body.topic, 'Updated integration testing');
  assert.equal(update.body.focus_score, 5);

  const remove = await api(`/sessions/${id}`, { method: 'DELETE' });
  assert.equal(remove.response.status, 204);
  const afterDelete = await api('/sessions');
  assert.deepEqual(afterDelete.body, []);
});

test('validation rejects incomplete input and missing records return 404', async () => {
  const invalid = await api('/sessions', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ topic: '', duration_minutes: 0, focus_score: 7, studied_on: 'nope' })
  });
  assert.equal(invalid.response.status, 400);
  assert.ok(invalid.body.fields.topic);
  assert.ok(invalid.body.fields.duration_minutes);

  const missing = await api('/sessions/999999', { method: 'DELETE' });
  assert.equal(missing.response.status, 404);
});
