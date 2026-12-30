# AI workflow

I used ChatGPT/Codex to review the assignment, challenge the earlier proposed scope, scaffold the project, draft API and UI code, and identify high-risk cases. I kept the product decisions grounded in the assignment: a coherent document lifecycle, clear sharing rules, low-friction demo accounts, and a single deployable service.

Changes to the earlier AI proposal:

- Replaced NestJS, Prisma, Supabase, and separate frontend/backend hosting with Express, built-in SQLite, and one production server. This removes external account setup and reduces integration risk inside the timebox.
- Kept TipTap because it provides reliable structured rich text without writing an editor from scratch.
- Limited import to `.txt` and `.md` with explicit UI copy rather than implying full DOCX support.
- Made backend permissions and a meaningful permission test a core requirement.

Verification: ran the backend permission test, built the frontend, and smoke-tested that the production server serves the HTML and document API. Browser interaction testing and live deployment remain to be completed and are not claimed as finished.
