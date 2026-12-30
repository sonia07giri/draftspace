import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, EMPTY_DOC } from '../src/store.js';
import { createApp } from '../src/app.js';

test('owner, editor, viewer and outsider permissions persist', async () => {
  const db = createStore(':memory:');
  const server = createApp(db).listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (user, method, path, body) => fetch(base + path, {
    method, headers: { 'x-demo-user': user, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  try {
    let response = await request('alex', 'POST', '/api/documents', { title: 'Plan' });
    assert.equal(response.status, 201);
    const { id } = await response.json();
    const listed = await (await request('alex', 'GET', '/api/documents')).json();
    assert.equal(listed[0].id, id);
    assert.equal('content' in listed[0], false);
    assert.equal(typeof listed[0].preview, 'string');
    assert.equal((await request('sam', 'GET', `/api/documents/${id}`)).status, 403);
    response = await request('alex', 'POST', `/api/documents/${id}/shares`, { userId: 'jordan', permission: 'editor' });
    assert.equal(response.status, 201);
    response = await request('jordan', 'PATCH', `/api/documents/${id}`, { content: EMPTY_DOC });
    assert.equal(response.status, 200);
    assert.deepEqual(Object.keys(await response.json()).sort(), ['id', 'updatedAt']);
    await request('alex', 'POST', `/api/documents/${id}/shares`, { userId: 'jordan', permission: 'viewer' });
    assert.equal((await request('jordan', 'PATCH', `/api/documents/${id}`, { title: 'No' })).status, 403);
    assert.equal((await request('jordan', 'GET', `/api/documents/${id}`)).status, 200);
    assert.equal((await request('jordan', 'POST', `/api/documents/${id}/shares`, { userId: 'sam', permission: 'editor' })).status, 403);
    await request('alex', 'DELETE', `/api/documents/${id}/shares/jordan`);
    assert.equal((await request('jordan', 'GET', `/api/documents/${id}`)).status, 403);
  } finally { server.close(); db.close(); }
});
