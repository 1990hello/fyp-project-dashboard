# FYP Micro-Glider Build Log — GitHub Pages site

The FYP board, migrated from the Muse space to GitHub Pages, same pattern as the Sydney Trip Hub.

- **Live site:** https://1990hello.github.io/fyp-project-dashboard/ (after Pages is enabled — see below)
- **Repo:** https://github.com/1990hello/fyp-project-dashboard (public)
- **Data:** Google Sheet "FYP Micro-Glider Build Log" — https://docs.google.com/spreadsheets/d/1T-Mm1A-y5L6KfHgxt-TnBVpMhSr3cx7quztj6sdt_oI/edit
- **Backend:** `Code.gs` (Google Apps Script bound to that sheet)

## What the site has

Fixed header with the progress bar (3 Dec 2026 → final report 31 Mar 2027, interim-report tick 10 Dec), full-size tabs Chloe / A Day at NTU / Body map / Grip, scrollable Kanban + build log + Explore prompts, specs collapsed at the bottom. The Body map uses the approved straight-body image (long dark hair, different colour from the grey body, hands and feet in frame), map on the left, explanation on the right — dots can be added, dragged to reposition, and their explanations edited.

The page ships with a saved snapshot of the board from 9 Dec 2026 (13 tasks, 7 specs, 5 prompts, 3 log entries, 6 body dots) so it works even before the script is connected. Once the script is live, it reads and writes the sheet instead. Edits made before then are kept on that device only (localStorage).

## Setup still needed (2 manual steps)

### 1. Deploy the Apps Script (makes the site read/write the sheet)

1. Open the sheet above → Extensions → Apps Script.
2. Delete any placeholder code and paste in `Code.gs` from this repo.
3. Deploy → New deployment → Web app → Execute as: Me → Who has access: Anyone → Deploy.
4. Copy the `/exec` URL it gives you.
5. In `index.html`, replace `__SCRIPT_URL__` with that URL (the `SCRIPT_URL` line near the top of the script), commit and push.
6. After any later change to `Code.gs`: Deploy → Manage deployments → edit the deployment → New version. The `/exec` URL keeps running the old version until you do this.

Why GET, not POST: a fetch POST to an Apps Script `/exec` URL is redirected by Google and the request body is lost, so writes never arrive. GET parameters survive the redirect — this is the same fix that made the Sydney hub work.

### 2. Enable GitHub Pages

Repo → Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save. The site appears at https://1990hello.github.io/fyp-project-dashboard/ within a minute or two.

## Privacy note

The repo is public and the site is public, like the Sydney hub. The sheet itself is private — only the Apps Script (running as Abel) can read/write it, and the script URL is the only key. Anyone who finds the site could tap around and edit the board through the script, so if that ever becomes a problem, restrict the script or make the repo private and revisit.
