# Host on a Docker server

Complete [local setup](../setup.md). On a server with [Docker Engine](https://docs.docker.com/engine/install/), clone the repository and transfer .env and members.yaml privately. Use a DNS name pointing to this server. Keep a copy of the working local settings elsewhere.

Set APP_ORIGIN in the server .env to your public HTTPS origin without a trailing slash. Keep PORT at 3000. Register that origin plus `/auth/hardcover/callback` in [Hardcover Developer Apps](https://hardcover.app/account/api). The app listens on the container network when the origin uses HTTPS.

Run from the project root in a POSIX shell. Mounting .env lets Node parse the same quoted values as local setup.

```sh
mkdir -p data
docker build -t friendly-library .
docker run -d --name friendly-library --restart unless-stopped \
  -e DB_PATH=/data/library.sqlite -p 127.0.0.1:3000:3000 \
  -v "$PWD/.env:/app/.env:ro" -v "$PWD/members.yaml:/app/members.yaml:ro" \
  -v "$PWD/data:/data" friendly-library npm start
docker logs friendly-library
curl -fsS http://127.0.0.1:3000/ready
```

Allow time for the first catalog load. Use one reverse proxy on the host. For example, [install Caddy](https://caddyserver.com/docs/install), allow public ports 80 and 443 and use this [Caddyfile](https://caddyserver.com/docs/quick-starts/reverse-proxy) with your hostname.

```caddyfile
library.example.org {
    reverse_proxy 127.0.0.1:3000
}
```

Reload Caddy and open your HTTPS URL. Verify /ready, sign in and check Members. For member changes, validate locally, transfer the updated roster, then recreate the container to pick up replaced bind-mounted files. Run `docker stop friendly-library` and `docker rm friendly-library`, then repeat the run command from the same directory. Keep the data directory.

[Backups](backups.md) · [Updates](updates.md)
