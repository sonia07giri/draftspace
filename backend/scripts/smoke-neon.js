import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { createStore } from '../src/store.js';

const db = createStore();
const server = createApp(db).listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
let documentId;
const base = `http://127.0.0.1:${server.address().port}`;
const request = (user, method, path, body) => fetch(base + path, {
  method, headers: { 'x-demo-user': user, 'content-type': 'application/json' },
  body: body === undefined ? undefined : JSON.stringify(body),
});

try {
  const content = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Neon smoke test', marks: [{ type: 'bold' }] }] }] };
  let response = await request('alex', 'POST', '/api/documents', { title: 'Temporary Neon test', content });
  assert.equal(response.status, 201);
  documentId = (await response.json()).id;
  response = await request('alex', 'GET', `/api/documents/${documentId}`);
  assert.deepEqual((await response.json()).content, content);
  assert.equal((await request('sam', 'GET', `/api/documents/${documentId}`)).status, 403);
  assert.equal((await request('alex', 'POST', `/api/documents/${documentId}/shares`, { userId: 'jordan', permission: 'editor' })).status, 201);
  assert.equal((await request('jordan', 'PATCH', `/api/documents/${documentId}`, { title: 'Edited on Neon' })).status, 200);
  response = await request('alex', 'GET', `/api/documents/${documentId}`);
  assert.equal((await response.json()).title, 'Edited on Neon');
  assert.equal((await request('alex', 'POST', `/api/documents/${documentId}/shares`, { userId: 'jordan', permission: 'viewer' })).status, 201);
  assert.equal((await request('jordan', 'PATCH', `/api/documents/${documentId}`, { title: 'Blocked' })).status, 403);
  assert.equal((await request('alex', 'DELETE', `/api/documents/${documentId}/shares/jordan`)).status, 204);
  assert.equal((await request('jordan', 'GET', `/api/documents/${documentId}`)).status, 403);
  console.log('Neon API smoke test passed: create, rich-text retrieval, rename, sharing, permissions, revoke.');
} catch (error) {
  console.error('Neon API smoke test failed:', error.message);
  process.exitCode = 1;
} finally {
  if (documentId) await request('alex', 'DELETE', `/api/documents/${documentId}`);
  await new Promise(resolve => server.close(resolve));
  await db.end();
}
