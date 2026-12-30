import express from 'express';
import { randomUUID } from 'node:crypto';
import { USERS, EMPTY_DOC, access, documentDto, documentSummaryDto } from './store.js';

const invalid = (res, message) => res.status(400).json({ error: message });
const forbidden = (res) => res.status(403).json({ error: 'You do not have access to this document.' });

function validContent(value) {
  return value && typeof value === 'object' && !Array.isArray(value) && value.type === 'doc' &&
    Array.isArray(value.content) && JSON.stringify(value).length <= 1_000_000;
}

export function createApp(db) {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use('/api', (req, res, next) => {
    const userId = req.get('x-demo-user');
    if (!USERS.some(u => u.id === userId)) return res.status(401).json({ error: 'Select a demo user.' });
    req.userId = userId;
    next();
  });

  app.get('/api/users', (_req, res) => res.json(USERS));

  app.get('/api/documents', (req, res) => {
    const rows = db.prepare(`SELECT d.*, CASE WHEN d.owner_id = ? THEN 'owner' ELSE s.permission END AS role
      FROM documents d LEFT JOIN shares s ON s.document_id = d.id AND s.user_id = ?
      WHERE d.owner_id = ? OR s.user_id = ? ORDER BY d.updated_at DESC`).all(req.userId, req.userId, req.userId, req.userId);
    res.json(rows.map(row => documentSummaryDto(row, row.role)));
  });

  app.post('/api/documents', (req, res) => {
    const title = req.body?.title ?? 'Untitled document';
    const content = req.body?.content ?? EMPTY_DOC;
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) return invalid(res, 'Title must be 1–120 characters.');
    if (!validContent(content)) return invalid(res, 'Invalid document content.');
    const id = randomUUID();
    const now = new Date().toISOString();
    db.prepare('INSERT INTO documents VALUES (?, ?, ?, ?, ?, ?)').run(id, req.userId, title.trim(), JSON.stringify(content), now, now);
    res.status(201).json(documentDto(db.prepare('SELECT * FROM documents WHERE id = ?').get(id), 'owner'));
  });

  app.get('/api/documents/:id', (req, res) => {
    const { doc, role } = access(db, req.params.id, req.userId);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });
    if (!role) return forbidden(res);
    res.json(documentDto(doc, role));
  });

  app.patch('/api/documents/:id', (req, res) => {
    const { doc, role } = access(db, req.params.id, req.userId);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });
    if (!role || role === 'viewer') return forbidden(res);
    const { title, content } = req.body || {};
    if (title === undefined && content === undefined) return invalid(res, 'Provide a title or content.');
    if (title !== undefined && (typeof title !== 'string' || !title.trim() || title.trim().length > 120)) return invalid(res, 'Title must be 1–120 characters.');
    if (content !== undefined && !validContent(content)) return invalid(res, 'Invalid document content.');
    const now = new Date().toISOString();
    db.prepare('UPDATE documents SET title = ?, content = ?, updated_at = ? WHERE id = ?')
      .run(title === undefined ? doc.title : title.trim(), content === undefined ? doc.content : JSON.stringify(content), now, doc.id);
    res.json({ id: doc.id, updatedAt: now });
  });

  app.delete('/api/documents/:id', (req, res) => {
    const { doc, role } = access(db, req.params.id, req.userId);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });
    if (role !== 'owner') return forbidden(res);
    db.prepare('DELETE FROM documents WHERE id = ?').run(doc.id);
    res.status(204).end();
  });

  app.get('/api/documents/:id/shares', (req, res) => {
    const { doc, role } = access(db, req.params.id, req.userId);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });
    if (!role) return forbidden(res);
    const rows = db.prepare('SELECT user_id AS userId, permission FROM shares WHERE document_id = ?').all(doc.id);
    res.json(rows.map(row => ({ ...row, user: USERS.find(u => u.id === row.userId) })));
  });

  app.post('/api/documents/:id/shares', (req, res) => {
    const { doc, role } = access(db, req.params.id, req.userId);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });
    if (role !== 'owner') return forbidden(res);
    const { userId, permission } = req.body || {};
    if (!USERS.some(u => u.id === userId) || userId === doc.owner_id) return invalid(res, 'Choose another demo user.');
    if (!['viewer', 'editor'].includes(permission)) return invalid(res, 'Choose viewer or editor access.');
    db.prepare('INSERT INTO shares VALUES (?, ?, ?) ON CONFLICT(document_id, user_id) DO UPDATE SET permission = excluded.permission')
      .run(doc.id, userId, permission);
    res.status(201).json({ userId, permission });
  });

  app.delete('/api/documents/:id/shares/:userId', (req, res) => {
    const { doc, role } = access(db, req.params.id, req.userId);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });
    if (role !== 'owner') return forbidden(res);
    db.prepare('DELETE FROM shares WHERE document_id = ? AND user_id = ?').run(doc.id, req.params.userId);
    res.status(204).end();
  });

  app.use((error, _req, res, _next) => {
    if (error.type === 'entity.too.large') return invalid(res, 'Document exceeds the 1 MB limit.');
    if (error instanceof SyntaxError && 'body' in error) return invalid(res, 'Invalid JSON.');
    console.error(error);
    res.status(500).json({ error: 'Something went wrong.' });
  });
  return app;
}
