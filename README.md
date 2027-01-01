# The Friendly Library

A self-hosted book-sharing app for friends who use [Hardcover](https://hardcover.app/). Each member keeps an **Owned** list on Hardcover. The app combines those lists into a private catalog.

If two friends own the same book, it appears once with two owners.

## Start here

- [First-time setup](docs/setup.md) walks you through getting a Hardcover token, registering sign-in, and checking your first catalog.
- [Adding and removing members](docs/members.md) explains who can join, how to share an Owned list, and how to check changes before restarting.
- [Using the library](docs/features.md) covers finding books and comparing copies.
- [Configuration](docs/configuration.md) lists every setting, its default, and when to change it.

After cloning the repository, install [Node.js 24](https://nodejs.org/) and run these commands in the project directory.

```sh
npm ci
npm run setup
```

Edit the generated `.env` and `members.yaml` using the [setup guide](docs/setup.md). Run `npm run check` to verify the catalog, then `npm start` and sign in at [localhost:3000](http://localhost:3000/).
