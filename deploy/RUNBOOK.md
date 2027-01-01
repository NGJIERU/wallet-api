# Deploy runbook: one Hetzner server, everything in Docker

Target: `wallet-api.jieru.dev` on one Ubuntu 24.04 server (Hetzner CX23, 2 vCPU, 4 GB RAM, Helsinki), running `docker-compose.prod.yml` with Caddy getting its own HTTPS certificate. Synthetic data only.

Server address and domain are written here because they are public DNS facts. Never put passwords, keys or `.env` contents in this file or in the repo.

Commands marked **[server]** run on the server (`ssh deploy@89.167.101.109`, after step 2). Commands marked **[mac]** run on your own machine. Steps 1 to 12 were run on 18 Dec 2026; the "Deploy log" at the bottom records what differed.

If SSH or `curl` stalls from your network, retry. To avoid a new handshake for every command, reuse one connection: `ssh -o ControlMaster=auto -o ControlPath=/tmp/wallet-ssh-%r -o ControlPersist=30m deploy@89.167.101.109 '<command>'` (later calls with the same `ControlPath` reuse it; close it with `ssh -O exit -o ControlPath=/tmp/wallet-ssh-%r deploy@89.167.101.109`).

## 0. Before you start
- The server clones the repo from GitHub, so everything the stack needs must be pushed to `main` first (the production compose file, Caddyfile, backup script). Push only after the owner says so.
- DNS: `dig +short wallet-api.jieru.dev` must print `89.167.101.109`, and `dig +short AAAA wallet-api.jieru.dev` must print nothing. The Cloudflare DNS record must be **DNS only** (grey cloud), or Caddy cannot get a certificate.
- Hetzner firewall: inbound TCP 22, 80, 443 only, attached to the server.

## 1. First login and updates  [mac, then server]
```bash
ssh root@89.167.101.109            # first time: check the fingerprint, then type yes
```
```bash
apt-get update && apt-get -y upgrade
apt-get -y install unattended-upgrades       # installs security updates by itself from now on
[ -f /var/run/reboot-required ] && echo "restart needed" || echo "no restart needed"
reboot                              # only if the upgrade says a restart is required; reconnect after a minute
```
Docker edits the firewall rules itself and can bypass a host `ufw`, so the Hetzner Cloud Firewall (outside the server) is the real gate. Do not rely on `ufw`.

## 2. A non-root user, then lock SSH down  [server, as root]
Create the user and give it your public key and sudo:
```bash
adduser --disabled-password --gecos "" deploy
usermod -aG sudo deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
cp /root/.ssh/authorized_keys /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys && chmod 600 /home/deploy/.ssh/authorized_keys
echo 'deploy ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/90-deploy && chmod 440 /etc/sudoers.d/90-deploy
```
**Open a second terminal and prove the new login works before you change anything else** (otherwise you can lock yourself out):
```bash
ssh deploy@89.167.101.109 'sudo whoami'      # [mac] must print: root
```
Only then, back in the root session, turn off root and password logins:
```bash
cat > /etc/ssh/sshd_config.d/10-hardening.conf <<'EOF'
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
EOF
sshd -t && systemctl reload ssh
sshd -T | grep -E '^(permitrootlogin|passwordauthentication|kbdinteractiveauthentication) '
```
The last command must show `no` three times. Keep the existing session open, and from your second terminal check that `ssh deploy@...` still works and `ssh root@...` is now refused. From here on use `deploy` only.

## 3. Swap space  [server]
The image build and Kafka are tight on 4 GB. A 2 GB swap file is a safety net, not a plan to run out of memory.
```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -m
```

## 4. Install Docker  [server]
From Docker's own apt repository (not a piped script):
```bash
sudo apt-get update && sudo apt-get install -y ca-certificates curl git
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker deploy        # then log out and back in so the group applies
docker version && docker compose version
systemctl is-enabled docker           # must print: enabled (the stack comes back after a reboot)
```
Membership of the `docker` group is root-equivalent on this server. That is accepted for a single-owner demo box.

## 5. Get the code  [server]
```bash
git clone https://github.com/NGJIERU/wallet-api.git ~/wallet-api
cd ~/wallet-api && git log --oneline -1       # must show the commit you expect
echo 'export COMPOSE_FILE=docker-compose.prod.yml' >> ~/.bashrc && source ~/.bashrc
```
`COMPOSE_FILE` makes every later `docker compose ...` use the production file.

## 6. Create `.env` with fresh secrets  [server]
These values exist only on the server. Do not paste the file or its values anywhere.
```bash
cd ~/wallet-api && umask 077
cat > .env <<EOF
DB_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -base64 48)
SITE_ADDRESS=wallet-api.jieru.dev
PUBLIC_BIND=0.0.0.0
HTTP_PORT=80
HTTPS_PORT=443
BACKUP_INTERVAL_SECONDS=86400
BACKUP_KEEP=7
EOF
ls -l .env                            # must be -rw------- (600)
grep -c . .env                        # 8 lines; do not print the file
```
`PUBLIC_BIND=0.0.0.0` is IPv4 only on purpose (see `.env.example`). Do not create a DNS `AAAA` record.

## 7. Start the stack  [server]
```bash
cd ~/wallet-api
docker compose up -d --build          # the first build takes a few minutes
docker compose ps
docker compose logs -f caddy          # watch for the certificate; Ctrl-C when you see it obtained
```
Caddy asks Let's Encrypt for a certificate over port 80 and keeps it in the `caddy-data` volume. **Never run `docker compose down -v`**: it deletes that volume and the database, and repeated certificate requests hit Let's Encrypt's rate limits.

## 8. Check it from outside  [mac]
```bash
BASE=https://wallet-api.jieru.dev
curl -sI $BASE/actuator/health | head -1                  # HTTP/2 200
curl -sI http://wallet-api.jieru.dev/actuator/health | head -3   # a redirect (308) to https
curl -s -o /dev/null -w '%{http_code}\n' $BASE/actuator/metrics  # 404
curl -s -o /dev/null -w '%{http_code}\n' $BASE/                  # 200, the web app
curl -s -o /dev/null -w '%{http_code}\n' $BASE/playground/       # 200
echo | openssl s_client -connect wallet-api.jieru.dev:443 -servername wallet-api.jieru.dev 2>/dev/null | openssl x509 -noout -issuer -subject -enddate
for p in 5432 6379 9092 8080; do nc -z -G 4 89.167.101.109 $p && echo "port $p OPEN (bad)" || echo "port $p closed"; done
```

### The check that matters most: the real client address
With `PUBLIC_BIND=0.0.0.0` Caddy sees public clients directly, and the app must key the login limiter on your real address and ignore a forged `X-Forwarded-For`.
```bash
# [mac] one login attempt with a forged header, then find your public address
curl -s -o /dev/null -w '%{http_code}\n' -H 'Content-Type: application/json' -H 'X-Forwarded-For: 1.2.3.4' \
  -d '{"email":"nobody@example.com","password":"wrongwrong"}' $BASE/auth/login        # 401
curl -4 -s https://ifconfig.me; echo
```
```bash
# [server] the limiter key must be your public address, not 1.2.3.4 and not a 172.x Docker address
docker compose exec -T redis redis-cli --scan
```
If the key shows `1.2.3.4` or a private address, **stop**: bring the stack down with `docker compose stop caddy` and fix it before anything else.

## 9. Smoke test, then audit  [mac, server]
Use the examples in `docs/API.md` against `$BASE` (register two users, deposit, replay the same key, transfer, withdraw, overdraw). Then:
```bash
# [server] wait for the outbox to drain, then run the audit
docker compose exec -T postgres psql -U wallet -d wallet -f - < docs/chain-audit.sql
docker compose logs app | grep -c ' ERROR '          # 0
docker stats --no-stream; free -m                    # memory headroom
```
Expected audit result: 0 broken accounts, 0 unpublished, 0 duplicate event ids, and ledger = outbox = notifications = processed events.

## 10. Reboot test  [server, then mac]
```bash
sudo reboot            # reconnect after a minute or two
```
```bash
curl -sI $BASE/actuator/health | head -1             # [mac] 200 again, with no manual start
```
The audit counts must be unchanged, and the certificate must not have been requested again.

## 11. Copy backups off the server  [mac]
The `backup` service dumps to a Docker volume on the same machine, so a lost server would take the dumps with it. Pull them to your Mac:
```bash
mkdir -p ~/wallet-backups
ssh deploy@89.167.101.109 'cd ~/wallet-api && rm -rf ~/dump-out && docker compose cp backup:/backups ~/dump-out'
scp -r deploy@89.167.101.109:~/dump-out ~/wallet-backups/$(date +%F)
```
Do this after the first deploy and before big changes. Hetzner's paid server backups or snapshots are the alternative if you want it automatic.

## 12. Update to a new version  [server]
```bash
cd ~/wallet-api
git pull --ff-only
docker compose up -d --build         # rebuilds the app and Caddy (web app); the others stay up; expect a short gap while they restart
docker compose up -d --force-recreate caddy   # only needed when deploy/Caddyfile changed: a mounted file is not re-read by itself
docker compose ps && curl -sI http://127.0.0.1/actuator/health | head -1
```
To roll back, `git checkout <previous-commit>` and run `docker compose up -d --build` again. Database migrations (Flyway) only move forward, so a rollback after a new migration needs the backup restored; see "Restore" below.

## 13. Everyday commands  [server]
```bash
docker compose ps                                        # who is up
docker compose logs --since 10m app | tail -50           # recent app log
docker compose logs caddy | tail -30                     # certificate and proxy log
docker compose restart app                               # restart one service
docker compose stop caddy                                # close the public door at once (rest keeps running)
docker compose start caddy                               # open it again
```
Restore (dev or disaster): copy a dump into the postgres container, create a scratch database and `pg_restore -d <scratch> <dump>`, check row counts, then decide; this was done and checked on the local stack on 8 Dec 2026. Restoring over the live database is a deliberate manual step, not a script.

## 14. Serve the portfolio website too (optional)
The website lives in its own repo and has no build step. Caddy serves its `site/` folder at `jieru.dev`, next to the wallet.

1. DNS: an `A` record for `jieru.dev` pointing to `89.167.101.109`, **DNS only** (grey cloud), no `AAAA` record. Wait until `dig +short jieru.dev` prints that address, because Caddy asks for a certificate as soon as it starts.
2. Get the site and switch it on  [server]
```bash
git clone https://github.com/NGJIERU/jieru.dev.git ~/jieru.dev
cd ~/wallet-api && git pull --ff-only
printf 'PORTFOLIO_ADDRESS=jieru.dev\nPORTFOLIO_DIR=../jieru.dev/site\n' >> .env     # run once
docker compose up -d --build
docker compose up -d --force-recreate caddy
```
3. Check both sites  [mac]
```bash
curl -sI https://jieru.dev | head -1                                  # HTTP/2 200
curl -sI https://wallet-api.jieru.dev/actuator/health | head -1       # HTTP/2 200
```
To update the website later, run `cd ~/jieru.dev && git pull --ff-only`; no restart is needed. To switch it off, remove the two lines from `.env` and run `docker compose up -d`.

## 15. Serve the AI LMS backend too (optional)
The LMS lives in its own repo (`github.com/NGJIERU/fyp-ai-lms`) and runs as its own Compose project, `lms-prod`. Caddy reaches it over the shared network `lms-edge`; the LMS cannot reach the wallet's database, Kafka or Redis.

`docker-compose.prod.yml` always expects `lms-edge`. On a machine without the LMS, create it once with `docker network create lms-edge`, or Caddy will not start.

1. DNS: an `A` record for `lms-api.jieru.dev` pointing to `89.167.101.109`, **DNS only** (grey cloud), no `AAAA` record.
2. Start the LMS, which creates the network  [server]
```bash
git clone https://github.com/NGJIERU/fyp-ai-lms.git ~/fyp-ai-lms
cd ~/fyp-ai-lms/backend     # create .env here first: DATABASE_URL, SECRET_KEY, HUGGINGFACE_API_TOKEN
docker compose -f docker-compose.prod.yml up -d --build
```
3. Switch on the address  [server]
```bash
cd ~/wallet-api
echo 'LMS_ADDRESS=lms-api.jieru.dev' >> .env     # run once
docker compose up -d --no-deps --force-recreate caddy
```
4. Check both sites  [mac]
```bash
curl -s https://lms-api.jieru.dev/api/v1/health                       # {"status":"healthy"}
curl -sI https://wallet-api.jieru.dev/actuator/health | head -1       # HTTP/2 200
```
To switch it off, remove `LMS_ADDRESS` from `.env` and recreate Caddy as in step 3.

## Known limits of this setup
- One server, one copy of the data. The dumps are the only second copy, and only once you copy them off (step 11).
- Plain-HTTP traffic between Caddy and the app stays inside the Docker network; only Caddy is published.
- Open registration is behind the rate limiter, a 1 MB body cap and the Caddy path allow-list. It is a public demo: no real money, no real personal data.
- No monitoring or alerting. Check `docker compose ps` and the health URL by hand.

## Deploy log
### 18 Dec 2026: first deploy (commit `726b68c`), then the 401 fix (commit `84f4ec4`)

Done from an SSH session driven by an assistant, with the owner's key loaded in the SSH agent. Server: Hetzner CX23 (2 vCPU, 4 GB, 40 GB), Helsinki, Ubuntu 24.04.5. One run, not a benchmark.

| Step | Result |
|---|---|
| 1 | Updates applied, `unattended-upgrades` enabled, no restart needed |
| 2 | `deploy` user created and its login and `sudo` proven before anything was locked; `sshd -T` then showed `permitrootlogin no`, `passwordauthentication no`, `kbdinteractiveauthentication no` |
| 3 | 2 GB swap, in `/etc/fstab`; back after the reboot, 0 bytes used |
| 4 | Docker Engine 29.10.2, Compose v5.8.1, service enabled |
| 5 to 7 | Cloned at `726b68c`; `.env` mode 600 (never printed); six services up; Let's Encrypt certificate obtained within seconds of the first start (expires 18 Mar 2027); health returned 200 on the third 5-second poll after the stack started |
| 8 | Health 200 over HTTP/2; HTTP redirects with 308; `/actuator/metrics` and `/` give 404; no token gives 401; ports 5432, 6379, 9092, 8080 and 2019 closed from outside |
| 9 | A forged `X-Forwarded-For: 1.2.3.4` was ignored: the limiter key was the real client address. Smoke test over public HTTPS: balances 3800 and 900, replay returned the same transaction id, a different body gave 422, an overdraw gave 422, another user's account gave 404. Audit: 0 broken accounts, 0 unpublished, 0 duplicates, ledger = outbox = notifications = processed events = 4; 0 ERROR lines |
| 10 | After `systemctl reboot` all six services came back by themselves and health was 200 again within about a minute, with no manual start; the audit counts were unchanged and no second certificate was requested |
| 11 | Backups copied to `~/wallet-backups/<date>` on the Mac. That dump was the one written at the first start, before the smoke test (empty database, 811 bytes), so it proves the copy path only; the next scheduled dump is 24 hours after start |
| 12 | `git pull --ff-only` to `84f4ec4` and `up -d --build` recreated only the app; health was 200 within a minute (6th poll, 4 seconds apart, each with a 10-second timeout); audit counts unchanged, 0 ERROR lines; `/accounts` without a token now returns the problem-JSON 401 |

Memory with the stack up and idle: about 1.4 GB used of 3.8 GB, swap unused.

What differed from the steps, or was worth knowing:
- **Network from the owner's home to Helsinki was lossy.** About 8 of 20 plain-HTTP requests timed out, SSH stalled several times, and Hetzner's own Helsinki test host behaved the same, while a CDN-served site connected in under 40 ms. The server answered locally in 1 to 3 ms, and a phone on mobile data loaded the pages fast. The problem was that one route, not the server. Use retries (`curl --retry 6 --retry-all-errors`) for checks from that network; retrying a money call is safe because of the `Idempotency-Key`.
- **A command was lost to a dropped SSH connection** (the first swap attempt never ran). Check the result of each step; do not assume it ran.
- **The server's SSH port was probed within minutes of going live:** the auth log already showed failed root password logins from unrelated addresses. This is why step 2 matters.
- **Caddy logged a few `connection refused` lines to the app** while the app was still starting. They stop once the app is up and are not an error.
- **macOS `nc` uses `-G` for the connect timeout**, not `-w`; step 8 was corrected.
- **Not done:** no off-server automatic backup and no monitoring; the backup copy is a manual step.
