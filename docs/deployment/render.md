# Host on Render

First complete [local setup](../setup.md) and sign in once. Use a [Render account](https://dashboard.render.com/) and review [pricing](https://render.com/pricing). A [persistent disk](https://render.com/docs/disks) requires a paid service. Use one instance. Deployments with a disk can briefly interrupt access.

1. In the [dashboard](https://dashboard.render.com/), choose **New → Web Service**. Connect your fork or the public repository. Choose the branch containing these instructions and the Docker runtime using the root Dockerfile. Pick a region and a paid instance. Use manual deployments so you can back up before upgrades.
2. Under advanced settings, attach a disk at `/data`. Start with 1 GB if appropriate for your loan history. Set the health check path to `/ready`.
3. Add a [secret file](https://render.com/docs/configure-environment-variables#secret-files) named `members.yaml` containing the complete local roster. Use the following environment settings, replacing the example hostname with the service URL. Copy the credential values individually from .env without wrapping quotes.

| Variable | Value |
| --- | --- |
| APP_ORIGIN | https://your-library.onrender.com |
| PORT | 3000 |
| DB_PATH | /data/library.sqlite |
| MEMBERS_PATH | /etc/secrets/members.yaml |
| HARDCOVER_API_TOKEN | Personal token |
| HARDCOVER_CLIENT_ID | Web app client ID |
| HARDCOVER_CLIENT_SECRET | Web app client secret |
| SESSION_SECRET | Generated session secret, kept stable across deploys |

4. Create the service. Compare the actual URL in the dashboard with APP_ORIGIN. Correct it and redeploy if Render assigned a different hostname. In [Hardcover Developer Apps](https://hardcover.app/account/api), register that website and its full redirect URI, for example `https://your-library.onrender.com/auth/hardcover/callback`.
5. Open the service URL with `/ready` appended. Expect Ready. Open the root URL and sign in. Check the book and member counts. If startup fails, inspect Logs for a missing file or catalog error. Confirm the disk and roster paths exactly match the table.

## Update members

Edit the local roster, run `npm run check`, replace the contents of the secret file in Environment and save with a redeploy. Check Members after startup. Rotate credentials through the same Environment page. Keep a private copy outside Render.

[Render web services](https://render.com/docs/web-services) · [Backups](backups.md) · [Updates](updates.md)
