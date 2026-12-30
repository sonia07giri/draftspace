import pg from 'pg';

export const USERS = [
  { id: 'alex', name: 'Alex Morgan', email: 'alex@draftspace.demo', initials: 'AM', color: '#e9d5ca' },
  { id: 'jordan', name: 'Jordan Lee', email: 'jordan@draftspace.demo', initials: 'JL', color: '#d4e6d9' },
  { id: 'sam', name: 'Sam Rivera', email: 'sam@draftspace.demo', initials: 'SR', color: '#d9d7f2' },
];

export const EMPTY_DOC = { type: 'doc', content: [{ type: 'paragraph' }] };

export function createStore(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('DATABASE_URL is required. Copy .env.example to .env and set your Neon connection string.');
  const pool = new pg.Pool({ connectionString, max: 5, connectionTimeoutMillis: 10_000, idleTimeoutMillis: 30_000 });
  pool.on('error', error => console.error('PostgreSQL idle connection error:', error.message));
  return pool;
}

export async function access(db, documentId, userId) {
  const { rows } = await db.query('SELECT * FROM documents WHERE id = $1', [documentId]);
  const doc = rows[0];
  if (!doc) return { doc: null, role: null };
  if (doc.owner_id === userId) return { doc, role: 'owner' };
  const share = await db.query('SELECT permission FROM shares WHERE document_id = $1 AND user_id = $2', [documentId, userId]);
  return { doc, role: share.rows[0]?.permission || null };
}

export function documentDto(row, role) {
  return {
    id: row.id, title: row.title, content: typeof row.content === 'string' ? JSON.parse(row.content) : row.content,
    ownerId: row.owner_id, owner: USERS.find(u => u.id === row.owner_id),
    role, createdAt: new Date(row.created_at).toISOString(), updatedAt: new Date(row.updated_at).toISOString(),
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
