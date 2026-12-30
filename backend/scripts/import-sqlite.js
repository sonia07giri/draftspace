import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createStore } from '../src/store.js';
import { applyMigrations } from '../src/migrations.js';
import { importSqliteData } from '../src/import-sqlite.js';

const sourcePath = process.argv[2] && resolve(process.argv[2]);
if (!sourcePath || !existsSync(sourcePath)) {
  console.error('Usage: npm --prefix backend run db:import-sqlite -- <existing-sqlite-file>');
  process.exitCode = 1;
} else {
  let source;
  let db;
  try {
    source = new DatabaseSync(sourcePath, { readOnly: true });
    db = createStore(process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL);
    await applyMigrations(db);
    const result = await importSqliteData(source, db);
    console.log(`Imported ${result.importedDocuments}/${result.totalDocuments} documents and ${result.importedShares}/${result.totalShares} shares. Existing matching rows were left unchanged.`);
  } catch (error) {
    console.error('SQLite import failed; original file was not changed:', error.message);
    process.exitCode = 1;
  } finally {
    source?.close();
    await db?.end();
  }
}
