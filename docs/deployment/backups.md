# Back up and restore the library

Take a backup before upgrades and on a schedule that matches how much recent activity you could afford to lose. For an active library, start with daily backups. Keep several dated copies encrypted off the host. The loan database includes borrowing history and private notifications. Save your private roster and configuration separately. The catalog is rebuilt from Hardcover. Omit the session database and have members sign in again after recovery.

## Make a backup

The included command uses SQLite's online backup API, runs an integrity check and refuses to overwrite an existing file. Wait for the verified message. Use a fresh filename each time. A backup on the same disk is only a temporary copy.

**Local** — from the project directory with the correct DB_PATH in .env

```sh
mkdir -p backups
npm run backup -- "backups/loans-$(date +%Y%m%d-%H%M%S).sqlite"
```

**Fly.io** — set APP to your app name, then download the verified file

```sh
mkdir -p backups
FILE=loans-$(date +%Y%m%d-%H%M%S).sqlite
fly ssh console -a "$APP" -C "node /app/backup.js /tmp/$FILE" &&
  fly ssh sftp get -a "$APP" "/tmp/$FILE" "backups/$FILE"
```

**Docker** — run on the host

```sh
mkdir -p backups
FILE=loans-$(date +%Y%m%d-%H%M%S).sqlite
docker exec friendly-library node /app/backup.js "/tmp/$FILE" &&
  docker cp "friendly-library:/tmp/$FILE" "backups/$FILE"
```

**Render** — use the [service shell](https://render.com/docs/ssh) to run `node /app/backup.js /tmp/loans-YYYYMMDD.sqlite` with today's date. Use [Render SCP file transfer](https://render.com/docs/disks#transferring-files) to download it before the next deploy. Verify the local copy before removing temporary files.

## Restore safely

1. Schedule downtime. Prevent new requests and preserve a fresh copy of the current ledger. Restoring an older snapshot rolls back every loan and notification since that backup.
2. Test the chosen snapshot in an isolated checkout with no running server. Use a new output path. This verifies the database and makes a clean copy without writing to the source.

```sh
DB_PATH=backups/chosen.sqlite npm run backup -- backups/recovered.sqlite
```

3. For local or Docker recovery, stop the process or container. Put recovered.sqlite in the database directory under a **new** name, such as library-restored.sqlite. Ensure the service can read and write it. Update DB_PATH in .env or the Docker run command. Recreate the container if applicable.
4. On Fly, upload to a new path with `fly ssh sftp put -a "$APP" --mode 0600 backups/recovered.sqlite /data/library-restored.sqlite`. Change DB_PATH in fly.toml to that path and redeploy. On Render, transfer the file to the mounted /data directory using SSH, change DB_PATH in Environment and redeploy. Keep the new path for future updates. Never replace a live SQLite file.
5. Check /ready, sign in and verify known loans, history and member counts before reopening access. If the check fails, return DB_PATH to its previous value and restart. Keep the old database and its sidecar files together until recovery is confirmed.

For migration, use the same procedure on a new host with the original roster. Register the new HTTPS callback, update APP_ORIGIN and retire the old instance before accepting new loans.
