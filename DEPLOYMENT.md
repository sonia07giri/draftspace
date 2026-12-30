# Deploy DraftSpace on Render Free with Neon

The repository root is `draftspace/`. This deployment uses one Render Node web service for the frontend and API, and Neon PostgreSQL for durable data. No Render persistent disk is needed.

## Prepare Neon

1. Create a Neon project and database.
2. In Neon's **Connect** panel, copy the **pooled** connection string for `DATABASE_URL`. Keep its TLS query parameter. For `MIGRATION_DATABASE_URL`, optionally copy the **direct** connection string by turning connection pooling off. Neon recommends direct connections for schema migrations.
3. Put these values in your ignored local `.env` file if you want to test locally. Never commit or paste them into source files.
4. From the repository root, run `npm.cmd run db:migrate` on Windows PowerShell (or `npm run db:migrate` elsewhere). The server also applies pending migrations before it starts serving requests. No reset command is used.
5. If you have records in the old local SQLite file, back up `backend/data/draftspace.sqlite`, then run `npm.cmd --prefix backend run db:import-sqlite -- data/draftspace.sqlite` from the repository root. The import skips IDs already in Neon and leaves SQLite untouched.

## Push your code

From `C:\Users\ASUS\Desktop\Ajaia-Assessment\draftspace`:

```powershell
git status
git add .
git status
git commit -m "Migrate DraftSpace to Neon PostgreSQL"
git push origin main
```

Review `git status` before committing. `.env`, `node_modules`, build output, and SQLite files are ignored. The application code does not contain your database password.

## Configure Render

1. Create or update a **Web Service** connected to your GitHub `draftspace` repository. Choose the **Free** instance and **Node** runtime.
2. Leave **Root Directory** blank because `draftspace` is the repository root.
3. Set **Build Command** to:

   ```bash
   npm ci && npm --prefix frontend ci && npm --prefix backend ci && npm run build
   ```

4. Set **Start Command** to `npm start`.
5. Set `NODE_VERSION` to a Node 26 release supported by Render.
6. Add `DATABASE_URL` to Render's environment variables using the Neon **pooled** string. Optionally add `MIGRATION_DATABASE_URL` using the **direct** string for startup migrations. Do not add either value to GitHub.
7. Deploy. The server applies pending migrations, verifies the PostgreSQL connection, and only then listens on Render's `PORT`. If the database is unavailable, startup fails with an error instead of serving a broken app.
8. Open the Render URL, create and format a document, refresh, share it, and verify the recipient's permissions. Restart the Render service and reopen the document to confirm Neon persistence.

Render Free may sleep or restart the web process. Data remains in Neon because it is stored outside Render's ephemeral filesystem.

See [Neon's connection pooling guidance](https://neon.com/docs/connect/connection-pooling) and [Render's Node deployment guide](https://render.com/docs/deploy-node-express-app).
