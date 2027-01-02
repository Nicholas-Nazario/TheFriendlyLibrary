# Configuration

Use `.env` for settings and `members.yaml` for the allowlist. The [environment template](../.env.example) and [example roster](../members.example.yaml) show both formats. Run `npm run setup` to create missing files. Existing files stay intact.

After editing, run `npm run check` and restart the app. Environment variables supplied by your hosting service take precedence over `.env`.

## Library settings

| Setting | Default | How to change it |
| --- | --- | --- |
| `LIBRARY_NAME` | The Friendly Library | Put a name with spaces in quotes, such as `"Sunday Book Club"`. |
| `LIBRARY_TIME_ZONE` | `UTC` | Use an IANA time zone such as `America/New_York` for catalog and loan timestamps. Inbox timestamps use the browser’s local time. |
| `CATALOG_REFRESH_MINUTES` | `15` | Set a whole number from 1 to 1440. Shorter intervals make more Hardcover requests. |
| `INBOX_RETENTION_DAYS` | `90` | Set a whole number from 1 to 3650. Shortening this removes older messages on startup. Loan history stays in the ledger. |
| `APP_ORIGIN` | `http://localhost:3000` in the template | Set the exact browser-facing origin with no trailing slash. Register the matching OAuth redirect URI. |
| `PORT` | `3000` | Set the listening port from 1 to 65535. With a reverse proxy, this may differ from the public port. |
| `MEMBERS_PATH` | `members.yaml` next to the app | Override with an absolute path for a mounted private roster, such as `/etc/secrets/members.yaml`. |
| `DB_PATH` | `library.sqlite` | Use a persistent, writable location. Create the parent directory first. A new path starts a new ledger unless you move the database. |

For example, a book club that meets monthly might use

```dotenv
LIBRARY_NAME="Sunday Book Club"
LIBRARY_TIME_ZONE=Europe/London
CATALOG_REFRESH_MINUTES=30
INBOX_RETENTION_DAYS=180
```

## Credentials

The [setup guide](setup.md) explains how to obtain each value. Keep the three Hardcover values and your session secret in the server environment.

| Setting | When to update it |
| --- | --- |
| `HARDCOVER_API_TOKEN` | When the catalog token expires, is revoked, or changes accounts. Check list visibility for the new account. |
| `HARDCOVER_CLIENT_ID` and `HARDCOVER_CLIENT_SECRET` | When replacing the OAuth app or rotating its credentials. |
| `SESSION_SECRET` | Keep the generated value stable. To rotate it, stop the app, replace the secret, and move the old `.sessions.sqlite` file aside before restarting. Members will sign in again. |

For membership changes, follow [the roster guide](members.md). For storage and deployment, see [hosting](../README.md#hosting).
