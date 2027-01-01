# Adding and removing members

The library owner controls access through `members.yaml`. Each entry represents one Hardcover account. Everyone on the list can see the shared catalog, visible reviews, and borrowing history.

## Add a friend

1. Ask for their exact Hardcover username. For `https://hardcover.app/@sam`, the username is `sam`.
2. Ask them to create a list named **Owned** and make it visible to the account that supplies the library’s personal access token. An empty list works. A private list that only your friend can see will prevent the catalog from loading.
3. Open `members.yaml` in the project directory. Keep the existing entries and add one line under `members`, using two spaces before the dash. Use quotes, omit the @, and list each username once.

```yaml
members:
  - username: "river"
  - username: "sam"
```

4. Save the file and run `npm run check` with the library’s environment. You can do this while the old roster is still serving the site. Confirm the member count. If the check fails, correct the file before restarting.
5. Restart the app. For a local server, press Ctrl+C in its terminal and run `npm start`. For a hosted app, follow the roster update steps for [Fly.io](deployment/fly.md#update-members), [Render](deployment/render.md#update-members) or [Docker](deployment/docker.md).
6. Send your friend the library URL. They choose **Sign in with Hardcover** and approve access. A URL on `localhost` only works on your own computer. See [hosting](../README.md#hosting) for a shared address.

Check **Members** for the new account and its book count. Two people can own the same title, so the catalog count may grow by fewer books than the new member’s count.

## Update a collection

Members add or remove books on their Hardcover Owned lists. The app refreshes at startup and every 15 minutes by default. Check the update time in **Catalog**. A change to the roster requires a restart because the app reads usernames only at startup.

## Rename or remove a member

If a member changes their Hardcover username, replace the old username in the roster. The app identifies loans by Hardcover account ID.

Before removing someone, finish or cancel their active loans. Then delete their entry, leave at least one member, run `npm run check`, and restart. The removed account loses access. Past loans remain in the ledger and show **Former member** for that account.

[Example roster](../members.example.yaml) · [First-time setup](setup.md) · [Using the library](features.md)
