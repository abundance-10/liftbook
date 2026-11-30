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

## Downloadable workout program

`workout-plan.pdf` is Liftbook's downloadable two-page routine reference.
It reproduces the exercise prescription and muscle coverage of the user's
**version 28** plan. The hosted export is reformatted; it is not a
byte-for-byte copy of the originally supplied PDF.

The **Workout** and **More** tabs open the same in-app PDF viewer. It stays inside Liftbook and has a readable list fallback for iPhone. A separate Download link saves the standalone PDF.
The file uses a stable path so the same link keeps working across revisions.

For every program change, update both:
1. `app.js`, including affected exercises, reps, sets, and rest periods.
2. `workout-plan.pdf`, including the weekly muscle coverage and volume labels.

Update the displayed version label and service-worker assets together.
Keep all existing equipment IDs and workout records unchanged.
The PDF is stored publicly in GitHub Pages, not Google Drive.
