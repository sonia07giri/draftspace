# AI workflow

I used ChatGPT/Codex to review the assignment, challenge the earlier proposed scope, scaffold the project, draft API and UI code, and identify high-risk cases. I kept the product decisions grounded in the assignment: a coherent document lifecycle, clear sharing rules, low-friction demo accounts, and a single deployable service.

Changes to the earlier AI proposal:

- Kept Express and one production server instead of introducing NestJS, Prisma, and separate hosting services. The initial SQLite storage was later migrated to Neon PostgreSQL for durable Render Free deployment without changing the API or UI.
- Kept TipTap because it provides reliable structured rich text without writing an editor from scratch.
- Limited import to `.txt` and `.md` with explicit UI copy rather than implying full DOCX support.
- Made backend permissions and a meaningful permission test a core requirement.

Verification: ran backend permission and SQLite-import tests against a PostgreSQL-compatible test adapter, applied the schema to Neon, imported the three existing local documents, and ran an API smoke test against Neon. The frontend build was also verified. Live deployment remains to be completed and is not claimed as finished.
