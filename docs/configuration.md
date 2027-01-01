# Configuration

Use `.env` for settings and `members.yaml` for the allowlist. The [environment template](../.env.example) and [example roster](../members.example.yaml) show both formats. Run `npm run setup` to create missing files. Existing files stay intact.

After editing, restart the app. Environment variables supplied by your hosting service take precedence over `.env`.

## Library settings

| Setting | Default | How to change it |
| --- | --- | --- |
| `LIBRARY_NAME` | The Friendly Library | Put a name with spaces in quotes, such as `"Sunday Book Club"`. |
| `APP_ORIGIN` | `http://localhost:3000` in the template | Set the exact browser-facing origin with no trailing slash. Register the matching OAuth redirect URI. |
| `PORT` | `3000` | Set the listening port from 1 to 65535. With a reverse proxy, this may differ from the public port. |
| `DB_PATH` | `library.sqlite` | Use a persistent, writable location. Create the parent directory first. A new path creates a new session store. |

For example, a book club that meets monthly might use

```dotenv
LIBRARY_NAME="Sunday Book Club"
```

## Credentials

The [setup guide](setup.md) explains how to obtain each value. Keep the three Hardcover values and your session secret in the server environment.

| Setting | When to update it |
| --- | --- |
| `HARDCOVER_API_TOKEN` | When the API token expires, is revoked, or changes accounts.  |
| `HARDCOVER_CLIENT_ID` and `HARDCOVER_CLIENT_SECRET` | When replacing the OAuth app or rotating its credentials. |
| `SESSION_SECRET` | Keep the generated value stable. To rotate it, stop the app, replace the secret, and move the old `.sessions.sqlite` file aside before restarting. Members will sign in again. |

For membership changes, follow [the roster guide](members.md).
