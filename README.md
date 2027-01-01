# The Friendly Library

A self-hosted book-sharing app for friends who use [Hardcover](https://hardcover.app/). Each member keeps an **Owned** list on Hardcover. The app combines those lists into a private catalog and tracks who has each copy.

If two friends own the same book, it appears once with two owners. You can request either copy independently. Arrange pickup or shipping directly with the owner.

## Try it on your computer

Install [Node.js 24](https://nodejs.org/en/download) and [Git](https://git-scm.com/downloads). Sign in to [Hardcover](https://hardcover.app/) and create a list named **Owned** with a book you recognize.

```sh
git clone https://github.com/Nicholas-Nazario/TheFriendlyLibrary.git
cd TheFriendlyLibrary
npm ci
npm run wizard
```

Keep [Hardcover API settings](https://hardcover.app/account/api) open for the personal token and Developer Apps. Follow the [setup guide](docs/setup.md#4-register-sign-in) for the registration fields. The wizard creates private files for one member. Prefer editing files yourself? Use [manual setup](docs/setup.md) instead of the wizard.

```sh
npm run check
npm start
```

Open [your library](http://localhost:3000), sign in and find your book in Catalog. The check verifies access to the lists. Signing in verifies OAuth. If anything fails, see [troubleshooting](docs/setup.md#if-something-goes-wrong).

## Hosting

Choose one host to give friends a shared HTTPS address. Run one instance with a persistent disk for loans and sessions. Check hosting costs before provisioning.

| Guide | Best fit |
| --- | --- |
| [Fly.io](docs/deployment/fly.md) | Command line, included fly.toml and deployment helper |
| [Render](docs/deployment/render.md) | Dashboard setup with a paid persistent disk |
| [Docker](docs/deployment/docker.md) | Your own server with an HTTPS reverse proxy |

## Share and maintain

1. [Add friends](docs/members.md) using their usernames. Each friend signs in through Hardcover and keeps an accessible Owned list. Only the administrator needs developer credentials.
2. [Request and return books](docs/features.md), read reviews and manage notifications.
3. [Customize settings](docs/configuration.md), [back up and restore loans](docs/deployment/backups.md) and [upgrade the app](docs/deployment/updates.md).

## Screenshots

| Explore | Members | My loans |
| --- | --- | --- |
| ![Explore shelves with available books](docs/screenshots/explore.png) | ![Library cards with links to each member’s books and reviews](docs/screenshots/members.png) | ![A received loan with a timer and return controls](docs/screenshots/loans.png) |

Run `npm test` for the offline test suite. The [MIT license](LICENSE) covers this project.
