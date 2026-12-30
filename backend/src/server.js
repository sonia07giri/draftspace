import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createStore } from './store.js';
import { createApp } from './app.js';
import { applyMigrations } from './migrations.js';

let db;
let migrationDb;
try {
  db = createStore();
  migrationDb = process.env.MIGRATION_DATABASE_URL ? createStore(process.env.MIGRATION_DATABASE_URL) : db;
  await applyMigrations(migrationDb);
  if (migrationDb !== db) await migrationDb.end();
  await db.query('SELECT 1');

  const app = createApp(db);
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist');
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  const port = Number(process.env.PORT || 3001);
  app.listen(port, () => console.log(`DraftSpace at http://localhost:${port}`));
} catch (error) {
  console.error('DraftSpace could not start. Check DATABASE_URL and PostgreSQL connectivity:', error.message);
  if (migrationDb && migrationDb !== db) await migrationDb.end();
  await db?.end();
  process.exitCode = 1;
}
