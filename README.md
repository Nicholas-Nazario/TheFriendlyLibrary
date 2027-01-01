# The Friendly Library

A self-hosted book-sharing app for friends who use [Hardcover](https://hardcover.app/). Each member keeps an **Owned** list on Hardcover. The app combines those lists into a private catalog and tracks who has each copy.

If two friends own the same book, it appears once with two owners. You can request either copy independently. Arrange pickup or shipping directly with the owner.

## Start here

- [First-time setup](docs/setup.md) walks you through getting a Hardcover token, registering sign-in, and checking your first catalog.
- [Adding and removing members](docs/members.md) explains who can join, how to share an Owned list, and how to check changes before restarting.
- [Using the library](docs/features.md) covers finding books, requesting a copy, managing loans, and reading notifications.
- [Configuration](docs/configuration.md) lists every setting, its default, and when to change it.

After cloning the repository, install [Node.js 24](https://nodejs.org/) and run these commands in the project directory.

```sh
npm ci
npm run setup
```

Edit the generated `.env` and `members.yaml` using the [setup guide](docs/setup.md). Run `npm run check` to verify the catalog, then `npm start` and sign in at [localhost:3000](http://localhost:3000/).

## Hosting

Set `APP_ORIGIN` to your public HTTPS origin without a trailing slash. Register the same origin plus `/auth/hardcover/callback` with Hardcover. Run one process behind an HTTPS reverse proxy forwarding to `PORT` (default 3000). Set `DB_PATH` to a file in a persistent, writable directory. Back up the loan database regularly. The separate encrypted session database uses the same path with `.sessions.sqlite` appended.

For Docker, build the image and mount your private roster and data directory at runtime.

```sh
mkdir -p data
docker build -t friendly-library .
docker run --env-file .env -e DB_PATH=/data/library.sqlite -p 127.0.0.1:3000:3000 \
  -v "$PWD/members.yaml:/app/members.yaml:ro" -v "$PWD/data:/data" friendly-library
```

The Docker example assumes an HTTPS public origin. For local HTTP development use `npm start`.

Run `npm test` to check the loan and inbox logic. The [MIT license](LICENSE) covers this project.
