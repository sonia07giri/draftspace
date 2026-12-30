export async function importSqliteData(source, db) {
  const documents = source.prepare('SELECT * FROM documents').all();
  const shares = source.prepare('SELECT * FROM shares').all();
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    let importedDocuments = 0;
    let importedShares = 0;
    for (const row of documents) {
      const result = await client.query(`INSERT INTO documents (id, owner_id, title, content, created_at, updated_at)
        VALUES ($1, $2, $3, $4::jsonb, $5, $6) ON CONFLICT (id) DO NOTHING`,
      [row.id, row.owner_id, row.title, row.content, row.created_at, row.updated_at]);
      importedDocuments += result.rowCount;
    }
    for (const row of shares) {
      const result = await client.query(`INSERT INTO shares (document_id, user_id, permission)
        VALUES ($1, $2, $3) ON CONFLICT (document_id, user_id) DO NOTHING`,
      [row.document_id, row.user_id, row.permission]);
      importedShares += result.rowCount;
    }
    await client.query('COMMIT');
    return { importedDocuments, totalDocuments: documents.length, importedShares, totalShares: shares.length };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { client.release(); }
}
