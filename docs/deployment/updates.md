# Upgrade the library

1. Schedule a short maintenance window. [Back up the ledger](backups.md) and save the private configuration and roster. Record the current version with `git rev-parse HEAD` and check `git status`. Keep local changes on a separate branch.
2. On a clean main branch run `git pull --ff-only`. Review changes to .env.example and the deployment files. Existing .env files are preserved by setup, so add any new required keys yourself.
3. Run `npm ci`, `npm test` and `npm run check` from the updated checkout. Confirm all members are present. Resolve any errors before replacing the working service.
4. For [Fly](fly.md), repeat the deployment command for the existing app and region. For [Render](render.md), manually deploy the checked commit from the dashboard. For [Docker](docker.md), rebuild the image and recreate the container with the same data directory. For local use restart `npm start`.
5. Confirm /ready returns Ready. Check sign-in, a known book and an existing loan. /health only reports that the process responds. A failed later refresh keeps the last complete catalog available, so check the catalog timestamp and server logs too.

## Roll back

Keep access paused during recovery. Inspect logs first. If the new version failed, use a separate checkout of the recorded commit and redeploy with the saved settings, or use the previous successful deploy in Render. Confirm the old version can read the current database before reopening access. If the schema is incompatible, follow the [restore procedure](backups.md). Check for activity since the backup before rolling back data.

To replace an expired token, open [Hardcover API settings](https://hardcover.app/account/api), update the private token locally, run `npm run check` and update the hosted environment. Follow the host guide for redeployment. Keep SESSION_SECRET stable unless you intend to sign everyone out.
