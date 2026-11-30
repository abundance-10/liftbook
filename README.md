# Liftbook

Private, offline-capable, gym-branch-specific workout tracker.

## Live website

Enable **Settings → Pages → Deploy from a branch**, selecting **main** and **/(root)**.
The site will be served at `https://abundance-10.github.io/liftbook/`.

On iPhone, open the address in Safari and use **Share → Add to Home Screen**.

## Future updates

Update files on the `main` branch. GitHub Pages republishes automatically.
The service worker prefers fresh files online and uses its cache offline.
Close/reopen the installed app or refresh to pick up a recent deployment.

## Data privacy

Workouts and equipment histories use local iPhone browser storage, not GitHub.
The app has no server-side login or cloud sync. The source code is public.
Export backups regularly from **More → Backup & restore**.
Changing the site address may require importing a backup.

The preloaded plan is based on the user's three-day v28 routine:
44 working sets per week, plus one optional pull-up set.

## Cloud sync enabled

Cloud syncing is available through the **More** tab.
Create a Liftbook login using your email and password, confirm your email,
then sign in on both your PC and iPhone with the same credentials.
Gym branches, equipment, saved workouts, and in-progress draft sets
sync automatically while online. Offline changes are retained locally.

**Supabase Auth requires an allowed redirect address.** Set the Site URL to
`https://abundance-10.github.io/liftbook/` and add the same value to
Authentication > URL Configuration > Redirect URLs.

Visit **More → Backup & restore** and export a backup before first sign-in
on a second device. For simultaneous offline edits, the last uploaded
version of an individual record may override an earlier version.
Each device's default unit and selected day stay device-local.

## Native Workout Plan and matching PDF

Version 28 is displayed in the fifth bottom tab, **Workout Plan**.
The original PDF's complete routine, head-to-toe primary and additional
muscle coverage, and progression rules are preserved in the app.

The workout prescriptions come directly from `EXERCISES` in `app.js`.
Coverage labels and explanations come from `plan.js`.
The native Plan page and downloadable `workout-plan.pdf` are generated
from those same sources. Both use Liftbook's dark visual theme.

When updating the training program, keep these files synchronized:
1. Update relevant exercises, reps, sets, rest, and RIR in `app.js`.
2. Update muscle exposures and notes in `plan.js`, when affected.
3. Regenerate `workout-plan.pdf` using `LiftbookPlan.createPdf()`.
4. Update version references and service worker cache.
5. Test the native Plan tab and verify identical PDF content.

The document header and footer both read:
`LIFTBOOK | TRAINING PROGRAM | VERSION 28`.
The two page subtitles are `Workout Plan` and
`Weekly Muscle Coverage`. Keep all text identical across formats.
The native app reflows cards on phones; the PDF preserves A4 pages.

Workout logs, gym equipment IDs, and historical records must remain intact.
Google Drive is not used. GitHub Pages hosts the public plan PDF.
