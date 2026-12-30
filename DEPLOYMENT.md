# Deploy DraftSpace on Render

These steps deploy the frontend and backend as **one web service**. They require a GitHub repository and your own Render account. Reviewers only need the resulting URL.

1. Create an empty GitHub repository. This project is already a Git repository at `C:\Users\ASUS\Desktop\Ajaia-Assessment\draftspace`. In a terminal in that folder, run:

   ```bash
   git config --global --add safe.directory C:/Users/ASUS/Desktop/Ajaia-Assessment/draftspace
   git add .
   git status
   git commit -m "Build DraftSpace assessment app"
   git branch -M main
   git remote add origin <your-github-repository-url>
   git push -u origin main
   ```

   The `safe.directory` command trusts only this repository path. It resolves Git's ownership warning caused by the sandbox account that created the folder. Run it only if you trust this project. Check `git status` before committing. Keep the three `package-lock.json` files. Do not push `node_modules`, `dist`, `.env`, or any `.sqlite` file. The `.gitignore` in `draftspace/` excludes them.
2. In Render, create **New → Web Service** and connect that repository.
3. Leave **Root Directory** blank because `draftspace` is the repository root. Choose the **Node** runtime.
4. Set **Build Command** to:

   ```bash
   npm ci && npm --prefix frontend ci && npm --prefix backend ci && npm run build
   ```

5. Set **Start Command** to `npm start`.
6. Set the environment variable `NODE_VERSION` to `26.15.0` (or another available Node release at least 22.13). Render sets `PORT` automatically.
7. For durable SQLite storage, choose a paid web service with a **persistent disk** mounted at `/var/data`, then set `DB_PATH=/var/data/draftspace.sqlite`. Render's Free web services do **not** support persistent disks; their SQLite data disappears after a spin-down, restart, or redeploy. Do not describe a Free deployment as durable.
8. Deploy, then visit the generated `https://…onrender.com` URL. Create a document, format it, refresh, share it with Jordan, switch to Jordan, and confirm it appears under **Shared with me**. Restart the service and reopen it to verify disk persistence.
9. Put the live URL in `SUBMISSION.md` and upload the source folder to Google Drive.

If a persistent disk is not available, you can still publish a short-lived demo on Render Free with the same build and start commands and default `DB_PATH`. Clearly tell reviewers that data resets on service restart. This does not meet durable cloud persistence, so use a persistent disk for the final submission if possible.
