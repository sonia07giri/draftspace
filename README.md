# DraftSpace

A focused collaborative document workspace for the Ajaia product engineering assessment. Create, format, import, save, reopen, and share documents across three seeded demo users.

## Requirements

- Node.js 22.13+ (Node 26 recommended)
- npm
- A Neon PostgreSQL database

## Run locally

**Windows PowerShell:** Copy `.env.example` to `.env` and set `DATABASE_URL` to your Neon pooled connection string. The `.env` file is ignored by Git. Then run:

```powershell
cd C:\Users\ASUS\Desktop\Ajaia-Assessment\draftspace
npm.cmd ci
npm.cmd --prefix backend ci
npm.cmd --prefix frontend ci
npm.cmd run dev
```

Open `http://localhost:5173`. Use `Ctrl+C` in that terminal to stop the servers. If you see an address-in-use message, another copy is already running; open the URL instead.

For other shells:

```bash
cd draftspace
npm ci
npm --prefix backend ci
npm --prefix frontend ci
npm run dev
```

Open `http://localhost:5173`. The Vite server proxies `/api` to the backend on port 3001. For a single-server production preview, run `npm run build` then `npm start` and open `http://localhost:3001`.

PowerShell can block `npm.ps1` through its execution policy. `npm.cmd` uses the Windows command wrapper without changing that policy.

## Demo flow

The **Viewing as** selector is in the fixed header, including when the left sidebar is collapsed. Seeded users are Alex (`alex@draftspace.demo`), Jordan (`jordan@draftspace.demo`), and Sam (`sam@draftspace.demo`). No password is required in this assessment demo.

1. As Alex, create a document, edit it, and wait for **Saved**.
2. Open **Access**, grant Jordan Editor or Viewer access. As owner, you can later change Jordan's role or revoke access in the same dialog.
3. Switch to Jordan and open **Shared with me** to verify access and permissions.
4. Switch to Sam to verify the document is not visible.

File import supports `.txt` and `.md` up to 500 KB. Markdown import recognizes `#` through `###` headings and `-`/`*` bullet lists; other Markdown syntax is imported as plain text. The editor supports bold, italic, underline, headings, bullet and numbered lists.

Editing writes a recovery copy to browser `localStorage` immediately and syncs to the API after 2.5 seconds without typing, or when you leave the editor. The dashboard API returns only metadata and a short preview; opening a document fetches its complete TipTap JSON.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run frontend and backend locally |
| `npm run build` | Build frontend to `frontend/dist` |
| `npm start` | Serve API and built frontend on `PORT` or 3001 |
| `npm test` | Run backend permission test |
| `npm run db:migrate` | Apply numbered PostgreSQL migrations |
| `npm run db:smoke` | Run a temporary end-to-end API check against the configured database |
| `npm --prefix backend run db:import-sqlite -- data/draftspace.sqlite` | Import legacy SQLite rows without changing the source file |

## Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon pooled PostgreSQL connection string |
| `MIGRATION_DATABASE_URL` | No | Neon direct connection for migrations and legacy import; falls back to `DATABASE_URL` |
| `PORT` | No | Backend HTTP port; defaults to `3001` locally and is supplied by Render |

The backend applies pending migrations before accepting requests. There is no Prisma client to generate and no database user seed: Alex, Jordan, and Sam remain demo users defined in backend code. If `DATABASE_URL` is missing or PostgreSQL cannot be reached, the backend does not start. For a single-server production preview, run `npm run build` then `npm start`.

To preserve old local documents, make a copy of `backend/data/draftspace.sqlite`, then run the import command above from the project root after configuring Neon. Imports are transactional and skip existing document/share IDs, so rerunning does not overwrite Neon records. The original SQLite file is never deleted. See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for Render steps.

## Current limitations

- Demo user switching is intentionally unauthenticated. It demonstrates the sharing logic but is not production security. A production app needs real sessions and verified identity.
- Editing is asynchronous. Two editors changing the same document at once use last write wins; real-time coediting and conflict handling are outside scope.
- Markdown import supports a small, documented subset. DOCX and attachments are not supported.
- Add the live deployment URL to `SUBMISSION.md` after publishing.
