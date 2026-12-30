import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { newDb } from 'pg-mem';
import { EMPTY_DOC } from '../src/store.js';
import { applyMigrations } from '../src/migrations.js';
import { importSqliteData } from '../src/import-sqlite.js';
import { createApp } from '../src/app.js';

test('owner, editor, viewer and outsider permissions persist', async () => {
  const { Pool } = newDb().adapters.createPg();
  const db = new Pool();
  await applyMigrations(db);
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
  } finally { server.close(); await db.end(); }
});

test('numbered migrations and optional SQLite import preserve document content and shares', async () => {
  const source = new DatabaseSync(':memory:');
  source.exec(`CREATE TABLE documents (id TEXT, owner_id TEXT, title TEXT, content TEXT, created_at TEXT, updated_at TEXT);
    CREATE TABLE shares (document_id TEXT, user_id TEXT, permission TEXT);`);
  const content = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Important', marks: [{ type: 'bold' }] }] }] };
  source.prepare('INSERT INTO documents VALUES (?, ?, ?, ?, ?, ?)').run('legacy-id', 'alex', 'Legacy', JSON.stringify(content), '2026-01-01T00:00:00.000Z', '2026-01-02T00:00:00.000Z');
  source.prepare('INSERT INTO shares VALUES (?, ?, ?)').run('legacy-id', 'jordan', 'editor');
  const { Pool } = newDb().adapters.createPg();
  const db = new Pool();
  try {
    await applyMigrations(db);
    const first = await importSqliteData(source, db);
    assert.equal(first.importedDocuments, 1);
    assert.equal(first.importedShares, 1);
    const row = (await db.query('SELECT * FROM documents WHERE id = $1', ['legacy-id'])).rows[0];
    assert.deepEqual(row.content, content);
    assert.equal((await db.query('SELECT permission FROM shares WHERE document_id = $1', ['legacy-id'])).rows[0].permission, 'editor');
    await importSqliteData(source, db);
    assert.equal((await db.query('SELECT * FROM documents WHERE id = $1', ['legacy-id'])).rows.length, 1);
    assert.equal((await db.query('SELECT * FROM shares WHERE document_id = $1', ['legacy-id'])).rows.length, 1);
  } finally { source.close(); await db.end(); }
});
