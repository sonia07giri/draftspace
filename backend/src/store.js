import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export const USERS = [
  { id: 'alex', name: 'Alex Morgan', email: 'alex@draftspace.demo', initials: 'AM', color: '#e9d5ca' },
  { id: 'jordan', name: 'Jordan Lee', email: 'jordan@draftspace.demo', initials: 'JL', color: '#d4e6d9' },
  { id: 'sam', name: 'Sam Rivera', email: 'sam@draftspace.demo', initials: 'SR', color: '#d9d7f2' },
];

export function createStore(path = process.env.DB_PATH || './data/draftspace.sqlite') {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, title TEXT NOT NULL,
      content TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shares (
      document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL, permission TEXT NOT NULL CHECK(permission IN ('viewer','editor')),
      PRIMARY KEY(document_id, user_id)
    );`);
  return db;
}

export const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };

export function access(db, documentId, userId) {
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(documentId);
  if (!doc) return { doc: null, role: null };
  if (doc.owner_id === userId) return { doc, role: 'owner' };
  const share = db.prepare('SELECT permission FROM shares WHERE document_id = ? AND user_id = ?').get(documentId, userId);
  return { doc, role: share?.permission || null };
}

export function documentDto(row, role) {
  return {
    id: row.id, title: row.title, content: JSON.parse(row.content),
    ownerId: row.owner_id, owner: USERS.find(u => u.id === row.owner_id),
    role, createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

function extractText(node) {
  if (typeof node?.text === 'string') return node.text;
  return Array.isArray(node?.content) ? node.content.map(extractText).filter(Boolean).join(' ') : '';
}

export function documentSummaryDto(row, role) {
  const { content, ...document } = documentDto(row, role);
  return { ...document, preview: extractText(content).slice(0, 160) };
}
