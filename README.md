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