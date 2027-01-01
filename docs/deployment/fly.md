# Host on Fly.io

Start with a working [local sign-in](../setup.md). Keep your local .env and members.yaml private. Use a dedicated Fly app for this library. The helper replaces its roster and credentials with the ones from this checkout.

## Create the app and storage

[Create a Fly account](https://fly.io/app/sign-up), review [pricing](https://fly.io/docs/about/pricing/) and [install flyctl](https://fly.io/docs/flyctl/install/). This configuration runs one always-on Machine and one [persistent volume](https://fly.io/docs/volumes/overview/). Expect charges and short interruptions during updates.

From the project root, sign in and pick a nearby region. The examples use a POSIX shell. Replace the app name with a globally unique name and set the region to your choice. Save both values for later.

```sh
fly auth login
fly platform regions
APP=your-unique-library-name
REGION=iad
fly apps create "$APP"
fly volumes create library_data --region "$REGION" --size 1 -a "$APP"
```

Create the volume once. On a retry, inspect `fly volumes list -a "$APP"` and reuse the same region. The [configuration](../../fly.toml) mounts it at /data and forwards HTTPS traffic to port 3000.

## Connect Hardcover and deploy

In [Hardcover Developer Apps](https://hardcover.app/account/api), edit the web app from local setup. Use the public website and add the callback printed below. Keep the localhost redirect for local testing if supported.

```sh
echo "https://$APP.fly.dev"
echo "https://$APP.fly.dev/auth/hardcover/callback"
npm run deploy:fly -- "$APP" "$REGION"
```

Review the member counts and type the app name when prompted. The helper checks the catalog, stages the three Hardcover credentials, session secret, public origin, optional library settings and base64 roster through [Fly secrets](https://fly.io/docs/apps/secrets/), then deploys with a single Machine on first launch. Fly [writes the roster](https://fly.io/docs/reference/configuration/#the-files-section) to /app/members.yaml. The local .env stays unchanged. Use a separate checkout and session secret for a separate library. Shell variables override .env.

## Verify

```sh
fly status -a "$APP"
fly volumes list -a "$APP"
curl -fsS "https://$APP.fly.dev/ready"
fly open -a "$APP"
```

Expect one running app Machine with the intended volume attached and a response of Ready. Sign in, check Catalog and Members, then [invite a friend](../members.md). Try requesting a book and cancelling the request together.

If deployment fails, run `fly logs -a "$APP"` and `fly checks list -a "$APP"`. A missing roster means the secret or file mapping is missing. A 503 from /ready means the first catalog has not loaded. Check list visibility and the API token. For sign-in errors, compare the exact HTTPS callback with Developer Apps. A failed deployment can leave staged secrets. Correct the inputs and rerun the helper before any other deploy.

## Update members

Edit your local members.yaml, run `npm run check`, then repeat the deploy command with the original app name and region. This also deploys local code changes. Check the branch and credentials first. Restarting alone will keep the old roster. For a roster-only change, after validation use

```sh
node -e "console.log('MEMBERS_YAML='+require('node:fs').readFileSync('members.yaml').toString('base64'))" | fly secrets import -a "$APP"
```

This assumes the default local roster path. Check Members again. For token rotation, update .env and redeploy. For a custom domain use [Fly domain setup](https://fly.io/docs/networking/custom-domain/) and set the public origin and callback consistently. The helper always targets the fly.dev address.

[Backups and recovery](backups.md) · [Updates](updates.md)
