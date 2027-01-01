# Cables and Crochet

A local, Squarespace/Canva-style WYSIWYG web app for designing knitting/crochet
pattern pages — hero banner, info boxes / full Overview page, content
sections, free-floating & inline images with text wrap, stickers, a guided
setup wizard, and print-accurate PDF export.

## Stack

- **Frontend**: plain HTML/CSS/JS, no build step (`index.html`, `app.js`,
  `app.css`, `colorpicker.js`, `presets.js`).
- **Backend**: `server.py` — a small Python stdlib HTTP server. Serves the
  static files and exposes `POST /export-pdf`, which renders a submitted
  HTML snapshot of the canvas to a PDF via **WeasyPrint** (a real CSS Paged
  Media implementation — reliably hits 99%+ full-bleed page coverage, where
  Chrome's own print-to-PDF silently truncates tall boxes immediately
  followed by a forced page break to ~80%).

## Running locally

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/python3 server.py
# open http://localhost:8765/index.html
```

## Caching

`server.py` already implements the cache strategy this app needs:

- `index.html` is served with `Cache-Control: no-store` — it must always be
  fresh so newly-bumped `?v=` asset URLs are picked up immediately.
- Every other file (`app.js?v=...`, `app.css?v=...`, fonts, etc.) is served
  `Cache-Control: public, max-age=31536000, immutable` — safe to cache
  forever in the browser AND at any CDN/reverse-proxy in front of it,
  because any real change ships under a new `?v=` query string, not by
  mutating the existing URL.

**Convention**: whenever `app.js`, `app.css`, `colorpicker.js` or
`presets.js` changes, bump its `?v=` in `index.html` in the same commit —
that's the only cache invalidation mechanism; without it, returning
visitors keep the stale cached file indefinitely.

## Deploying on Vultr (or any plain VPS)

1. Provision a small instance (1 vCPU / 1GB is plenty — this is a stdlib
   HTTP server plus WeasyPrint, no database).
2. Install system deps WeasyPrint needs for font/text rendering, plus the
   system libraries Chromium needs for Playwright-based PDF export
   (Debian/Ubuntu):
   ```bash
   sudo apt-get update && sudo apt-get install -y \
     python3-venv python3-pip \
     libpango-1.0-0 libpangocairo-1.0-0 libharfbuzz-subset0 \
     libgdk-pixbuf-2.0-0 libffi-dev
   ```
   (On older Ubuntu/Debian releases this package is named
   `libgdk-pixbuf2.0-0` instead — try that if the above 404s.)
3. Clone this repo, create the venv, install requirements (see above).
4. **One-time**, install Chromium's own system libraries (NSS, ATK, etc.)
   and the browser binary itself — needed by the PDF export endpoint
   (`/export-pdf-playwright` in `server.py`), which drives a real headless
   Chromium via Playwright rather than WeasyPrint (see "PDF export" above):
   ```bash
   sudo .venv/bin/playwright install-deps chromium   # system libraries, needs sudo
   .venv/bin/playwright install chromium             # ~130MB browser binary, no sudo
   ```
   The GitHub Actions deploy workflow (see below) re-runs the second
   command (no sudo needed, idempotent) on every deploy so a fresh venv
   always has the browser binary present — but the FIRST command (system
   libraries) is deliberately NOT automated, since the CI deploy account
   intentionally has no sudo access (see the CD section below) — re-run it
   manually after any OS-level upgrade that might drop those libraries.
5. Run it as a **user-level** systemd service (as the deploy user, not
   root) so it can be restarted without `sudo` — important for step 6's
   CI deploys, since giving a CI-controlled account passwordless root via
   `sudo` is a bigger blast radius than it needs to be:
   ```bash
   loginctl enable-linger deployuser   # keep it running after SSH disconnects
   su - deployuser
   export XDG_RUNTIME_DIR=/run/user/$(id -u)   # needed outside a full login session
   mkdir -p ~/.config/systemd/user
   cat > ~/.config/systemd/user/patternstudio.service << 'EOF'
   [Unit]
   Description=Cables and Crochet
   After=network.target

   [Service]
   WorkingDirectory=/opt/CablesAndCrochet
   Environment=PORT=8765
   ExecStart=/opt/CablesAndCrochet/.venv/bin/python3 server.py
   Restart=always

   [Install]
   WantedBy=default.target
   EOF
   systemctl --user daemon-reload
   systemctl --user enable --now patternstudio
   systemctl --user status patternstudio   # should say "active (running)"
   ```
6. Put it behind Nginx (or Caddy) for TLS + a real domain, and let that
   reverse proxy add `gzip`/`brotli` compression — the Python server itself
   doesn't compress responses. Minimal Nginx snippet:
   ```nginx
   server {
     listen 80;
     server_name pattern.example.com;
     location / {
       proxy_pass http://127.0.0.1:8765;
       proxy_set_header Host $host;
     }
   }
   ```
   Then `certbot --nginx` for free HTTPS.

`server.py` already binds `0.0.0.0` and reads `PORT`/`HOST` from the
environment, so no code changes are needed between local dev and the VPS —
only the systemd `Environment=` line (and your reverse proxy) differ.

## Continuous deployment (GitHub Actions)

`.github/workflows/deploy.yml` SSHes into the server and redeploys on every
push to `main` (or on-demand via the Actions tab → "Run workflow").

It runs: `git fetch && git reset --hard origin/main` → `pip install -r
requirements.txt` → `playwright install chromium` (re-downloads the
browser binary if missing, no-op otherwise) → `systemctl --user restart
patternstudio`, so the server's repo checkout must be a clean clone of
this repo with `.venv` already created once (step 3 above), Chromium's
system libraries already installed once (step 4 above), and the
user-level systemd service already installed (step 5 above). Deliberately
uses `systemctl --user`
rather than `sudo systemctl` — no `sudo`/root privileges are needed or
granted to the CI-controlled deploy account at all.

**One-time setup after the new server exists:**

1. Generate a dedicated deploy key (don't reuse your personal key):
   ```bash
   ssh-keygen -t ed25519 -f deploy_key -N "" -C "patternstudio-deploy"
   ```
2. On the server, append `deploy_key.pub` to the deploy user's
   `~/.ssh/authorized_keys`.
3. In the GitHub repo → Settings → Secrets and variables → Actions, add:
   - `DEPLOY_HOST` — the server's IP or domain
   - `DEPLOY_USER` — the deploy user (e.g. `deployuser`, not `root`)
   - `DEPLOY_SSH_KEY` — the **private** key contents (`deploy_key`, not `.pub`)
   - `DEPLOY_PATH` — the repo's path on the server, e.g. `/opt/CablesAndCrochet`
   - `DEPLOY_PORT` — optional, only if SSH isn't on port 22

Once those 5 secrets exist, every push to `main` auto-deploys.

## Known limitations / things to verify after deploying

- PDF export (`/export-pdf-playwright`) uses a real headless Chromium via
  Playwright — it fetches Google Fonts over the network the same way a
  real browser tab would, so a fully offline/airgapped box would need
  local font files instead. The older WeasyPrint-based `/export-pdf`
  endpoint is still present (unused by the client now, kept as a
  fallback) and has the same network-fonts caveat.
- Each export launches a fresh headless Chromium process server-side —
  more memory/CPU per request than WeasyPrint's pure-Python rendering,
  though still light for a single-user app. If this ever needs to serve
  many concurrent exports, consider reusing one long-lived `Browser`
  instance (opening a new `page` per request) instead of launching a
  whole new browser per export.
- Neither `/export-pdf` nor `/export-pdf-playwright` have rate limiting or
  a request size cap — add one (e.g. in Nginx) before exposing this
  publicly at scale.
