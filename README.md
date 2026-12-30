# DraftSpace

A focused collaborative document workspace for the Ajaia product engineering assessment. Create, format, import, save, reopen, and share documents across three seeded demo users.

## Requirements

- Node.js 22.13+ (Node 26 recommended)
- npm

## Run locally

```bash
cd draftspace
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..
npm run dev
```

Open `http://localhost:5173`. The Vite server proxies `/api` to the backend on port 3001. For a single-server production preview, run `npm run build` then `npm start` and open `http://localhost:3001`.

PowerShell users with script execution disabled can use `npm.cmd` in place of `npm`.

## Demo flow

The user switcher is at the bottom of the sidebar. Seeded users are Alex (`alex@draftspace.demo`), Jordan (`jordan@draftspace.demo`), and Sam (`sam@draftspace.demo`). No password is required in this assessment demo.

1. As Alex, create a document, edit it, and wait for **Saved**.
2. Open **Share**, grant Jordan Editor or Viewer access.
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

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3001` | Backend HTTP port |
| `DB_PATH` | `./data/draftspace.sqlite` | Persistent SQLite file path |

The SQLite file is created automatically. For deployment, set `DB_PATH` to a path on a persistent volume. A host with ephemeral storage will lose data after restarts. The frontend and backend can be deployed as one Node service: install dependencies in `frontend` and `backend`, build the frontend, then run `npm --prefix backend start` from the project root with `DB_PATH` set.

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for exact Render deployment steps and the required persistence setting.

## Current limitations

- Demo user switching is intentionally unauthenticated. It demonstrates the sharing logic but is not production security. A production app needs real sessions and verified identity.
- Editing is asynchronous. Two editors changing the same document at once use last write wins; real-time coediting and conflict handling are outside scope.
- Markdown import supports a small, documented subset. DOCX and attachments are not supported.
- Add the live deployment URL to `SUBMISSION.md` after publishing.
