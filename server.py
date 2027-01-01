#!/usr/bin/env python3
"""Static file server: index.html is never cached (so new ?v= version numbers
are always seen), but versioned assets (app.css?v=..., app.js?v=...) are
cached long-term for speed — the ?v= bump is what invalidates them, not
cache headers, so this is safe even with aggressive caching.

Also exposes POST /export-pdf: the client posts a fully-rendered standalone
HTML document (canvas content + resolved CSS, no editor chrome) and gets a
PDF back, rendered via WeasyPrint instead of the browser's own print-to-PDF.
WeasyPrint implements the real CSS Paged Media spec and does not suffer from
Chrome's print-fragmentation quirk where a tall box immediately followed by
a forced page-break gets silently truncated (~80% of requested height) —
verified: WeasyPrint reliably renders 99%+ of a full-bleed cover page where
Chrome capped out around 81%, with no risk of bleed-through onto page 2.
"""
import http.server
import socketserver
import json
import os

PORT = int(os.environ.get("PORT", 8765))
HOST = os.environ.get("HOST", "0.0.0.0")
NO_CACHE_PATHS = ("/", "/index.html", "/glossary.html", "/home.html")

try:
    import weasyprint
    HAVE_WEASYPRINT = True
except ImportError:
    HAVE_WEASYPRINT = False

class SmartCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        path = self.path.split("?", 1)[0]
        if path in NO_CACHE_PATHS:
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
            self.send_header("Pragma", "no-cache")
            self.send_header("Expires", "0")
        else:
            # Safe to cache hard: any real content change ships under a new ?v= URL.
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        # Cross-origin isolation: required for SharedArrayBuffer, which the
        # local in-browser background-removal model (@imgly/background-removal,
        # bg-removal.mjs) needs to run its worker off the main thread. Without
        # these two headers the browser silently falls back to a slower path
        # (or can stall) instead of cleanly erroring, so they're set site-wide.
        self.send_header("Cross-Origin-Opener-Policy", "same-origin")
        self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        super().end_headers()

    def do_POST(self):
        if self.path != "/export-pdf":
            self.send_error(404)
            return
        if not HAVE_WEASYPRINT:
            self.send_response(500)
            self.send_header("Content-Type", "text/plain")
            self.end_headers()
            self.wfile.write(b"WeasyPrint is not installed on the server.")
            return
        try:
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            payload = json.loads(body)
            html = payload["html"]
            base_url = payload.get("base_url", f"http://localhost:{PORT}/index.html")
            pdf_bytes = weasyprint.HTML(string=html, base_url=base_url).write_pdf()
            self.send_response(200)
            self.send_header("Content-Type", "application/pdf")
            self.send_header("Content-Disposition", 'attachment; filename="pattern.pdf"')
            self.send_header("Content-Length", str(len(pdf_bytes)))
            self.end_headers()
            self.wfile.write(pdf_bytes)
        except Exception as e:
            self.send_response(500)
            self.send_header("Content-Type", "text/plain")
            self.end_headers()
            self.wfile.write(f"Export failed: {e}".encode())

class ReusableTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    # ThreadingMixIn: handle multiple concurrent requests (static pages +
    # the WeasyPrint export call, which can take a couple seconds) without
    # one slow request blocking everyone else — needed once this is public.
    allow_reuse_address = True
    daemon_threads = True

if __name__ == "__main__":
    with ReusableTCPServer((HOST, PORT), SmartCacheHandler) as httpd:
        print(f"Serving (smart-cache) on {HOST}:{PORT} (weasyprint export: {HAVE_WEASYPRINT})")
        httpd.serve_forever()
