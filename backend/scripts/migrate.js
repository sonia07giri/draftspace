import { createStore } from '../src/store.js';
import { applyMigrations } from '../src/migrations.js';

let db;
try {
  db = createStore(process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL);
  await applyMigrations(db);
  console.log('PostgreSQL migrations are up to date.');
} catch (error) {
  console.error('PostgreSQL migration failed:', error.message);
  process.exitCode = 1;
} finally { await db?.end(); }
