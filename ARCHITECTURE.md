# Architecture and product decisions

## Product slice

DraftSpace concentrates on the complete document lifecycle: create, edit with basic formatting, save, reopen, import, and share. The UI separates owned and shared documents and makes permission levels visible. This is a stronger four-hour slice than a broader editor with incomplete persistence or sharing.

## System

`frontend/` is React, Vite, and TipTap. TipTap's structured JSON preserves formatting while allowing a usable toolbar. `backend/` is a small Express REST API backed by Neon PostgreSQL through `pg`. One Node server can serve the production frontend build and API, reducing deployment complexity.

PostgreSQL has `documents` and `shares` tables. A composite primary key on `(document_id, user_id)` prevents duplicate grants. Foreign keys delete sharing rows with their document. Demo users remain defined in code to make the review flow fast; there is no users table or seed step. Numbered SQL migrations are recorded in `schema_migrations` and applied transactionally before the server listens.

The API checks the selected demo user on every request. Owners can read, edit, delete, and manage shares; editors can read and edit; viewers can only read; outsiders cannot access the document. Frontend controls reflect these permissions, while the API enforces them.

TipTap JSON is stored in PostgreSQL `jsonb` because the editor needs its document tree, marks, headings, and lists to reopen faithfully. Plain text files would lose formatting. The list endpoint sends only metadata and a 160-character preview; the full JSON is fetched only when opening a document. Save responses return only the ID and timestamp.

Each edit is backed up immediately in browser `localStorage` for that demo user and document. Server saves wait for a 2.5-second typing pause, and writes are serialized to avoid an older save overwriting a newer save from the same tab. Leaving the editor flushes pending changes. On reload, a matching local draft is recovered; if the server changed, the user chooses whether to restore it. The server remains the shared source of truth; local storage is only a recovery cache and does not sync across devices.

## Tradeoffs

- Demo identity allows reviewers to exercise sharing instantly. It is not authentication and must be replaced before use with real users.
- Neon provides durable data independently of Render's ephemeral web-service filesystem. The app uses a small connection pool and reads credentials only from environment variables.
- The import parser handles `.txt` and a small Markdown subset safely as structured text. Full Markdown or DOCX fidelity would need dedicated parsing and more test coverage.
- Real-time collaboration, comments, and version history were deferred to protect core quality. Another 2–4 hours would go to real authentication, conflict detection using document revisions, and deployment hardening.
