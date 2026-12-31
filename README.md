# Pattern Studio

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
2. Install system deps WeasyPrint needs for font/text rendering (Debian/Ubuntu):
   ```bash
   sudo apt-get update && sudo apt-get install -y \
     python3-venv python3-pip \
     libpango-1.0-0 libpangocairo-1.0-0 libharfbuzz-subset0 \
     libgdk-pixbuf2.0-0 libffi-dev
   ```
3. Clone this repo, create the venv, install requirements (see above).
4. Run it under a process supervisor so it survives reboots/crashes —
   simplest is a systemd unit:
   ```ini
   # /etc/systemd/system/patternstudio.service
   [Unit]
   Description=Pattern Studio
   After=network.target

   [Service]
   WorkingDirectory=/opt/PatternMaker
   Environment=PORT=8765
   ExecStart=/opt/PatternMaker/.venv/bin/python3 server.py
   Restart=always
   User=www-data

   [Install]
   WantedBy=multi-user.target
   ```
   ```bash
   sudo systemctl enable --now patternstudio
   ```
5. Put it behind Nginx (or Caddy) for TLS + a real domain, and let that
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

## Known limitations / things to verify after deploying

- WeasyPrint needs system font packages installed for the Google Fonts
  used here (Playfair Display, Lato, etc. are loaded over the network via
  `<link>`, which WeasyPrint *can* fetch at render time — but a fully
  offline/airgapped box would need local font files instead).
- `/export-pdf` has no rate limiting or request size cap — add one (e.g. in
  Nginx) before exposing this publicly at scale.
