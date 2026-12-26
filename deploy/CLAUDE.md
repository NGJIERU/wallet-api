# deploy

Files mounted into the production-style stack (`docker-compose.prod.yml` at the project root).

- `backup.sh`: loop run by the `backup` service: `pg_dump -Fc` to `/backups` (temp name then rename), keeps the newest `BACKUP_KEEP` dumps, logs a failure and retries at the next interval, stops at once on `docker stop`; `BACKUP_ONCE=1` runs a single backup. Dumps stay on the same host, so copy them off the machine.
- `RUNBOOK.md`: step-by-step first deploy to the Hetzner server (SSH hardening, Docker, `.env`, start, outside checks including the real-client-address test, reboot test, copying backups off the host, updates, adding the portfolio website) with the log of the first deploy (18 Dec 2026) and what differed.
- `Caddyfile`: Caddy reverse proxy config: site address from `SITE_ADDRESS` (default `:80`), forwarded headers trusted only from private-range proxies, 1 MB request body cap, and an allow-list so only `/auth/*`, `/accounts*`, `/transfers*`, `/transactions/*` and `/actuator/health*` reach the app; the web app's pages (`/`, `/login`, `/history` and so on), `/assets/*` and `/favicon.svg` come from `/srv/app` inside the image (built by `frontend/Dockerfile`); `/playground/` serves the playground files; both with strict security headers. A new page in the web app must be added here. Every other path (including `/actuator/metrics`) gets 404. A second site block serves the optional portfolio website from `/srv/portfolio` at `PORTFOLIO_ADDRESS` (default `http://portfolio.localhost`).
- `playground/`: folder with the static API playground page that Caddy serves at `/playground/` (no build step).
- `load/`: folder with the k6 load-test script (`mini-load.js`), run by hand; not mounted by Compose.
