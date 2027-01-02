#!/usr/bin/env python3
"""Static file server: index.html is never cached (so new ?v= version numbers
are always seen), but versioned assets (app.css?v=..., app.js?v=...) are
cached long-term for speed — the ?v= bump is what invalidates them, not
cache headers, so this is safe even with aggressive caching.

Also exposes POST /export-pdf: the client posts a fully-rendered standalone
HTML document (canvas content + resolved CSS, no editor chrome) and gets a
PDF back, rendered via a REAL headless Chromium browser (Playwright),
calling its native print-to-PDF pipeline -- the same code path as a
browser's own "Print -> Save as PDF", just scripted instead of needing a
dialog. This replaced two earlier approaches that both hit real bugs:
WeasyPrint (a from-scratch CSS reimplementation that disagreed with the
live editor on font metrics, page-box sizing, and box-shadow/color-mix
syntax) and client-side html2canvas (a JS reimplementation of painting
that ALSO doesn't understand every modern CSS feature, e.g. color-mix()
threw "unsupported color function" and killed the whole export). A real
browser engine understands 100% of the CSS the live editor itself renders
with, because it's the literal same renderer -- nothing left to disagree.
Bonus over html2canvas: this produces a real vector/selectable-text PDF,
not a rasterized screenshot-per-page.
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

try:
    from playwright.sync_api import sync_playwright
    HAVE_PLAYWRIGHT = True
except ImportError:
    HAVE_PLAYWRIGHT = False

class SmartCacheHandler(http.server.SimpleHTTPRequestHandler):
    def send_response(self, code, message=None):
        # Track the status code being sent so end_headers() can tell a real
        # 200 apart from a 404/5xx -- see the comment there for why this
        # matters (a stale-before-fix missing asset getting cached forever).
        self._last_status = code
        super().send_response(code, message)

    def end_headers(self):
        path = self.path.split("?", 1)[0]
        status = getattr(self, "_last_status", 200)
        if path in NO_CACHE_PATHS or status >= 400:
            # A 404/500 must NEVER get the forever-cache header below --
            # confirmed bug: default-cover-photo.jpg got requested once
            # before the file existed, came back 404 WITH
            # "Cache-Control: public, max-age=31536000, immutable" (this
            # branch used to apply unconditionally, keyed only on path, not
            # status), and Cloudflare's edge cached that 404 for the full
            # year -- the file was later added and deployed correctly, but
            # every visitor kept getting the stale cached 404 regardless,
            # since nothing ever re-asked the origin. An error response
            # must always be either not-cached or very short-lived, so a
            # fixed/added file is visible again right away without
            # depending on someone remembering to manually purge a CDN.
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
        if self.path == "/export-pdf-playwright":
            return self._handle_playwright_export()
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

    def _handle_playwright_export(self):
        if not HAVE_PLAYWRIGHT:
            self.send_response(500)
            self.send_header("Content-Type", "text/plain")
            self.end_headers()
            self.wfile.write(b"Playwright is not installed on the server.")
            return
        try:
            length = int(self.headers.get("Content-Length", 0))
            body = self.rfile.read(length)
            payload = json.loads(body)
            html = payload["html"]
            base_url = payload.get("base_url", f"http://localhost:{PORT}/index.html")
            width_in = float(payload.get("width_in", 8.5))
            height_in = float(payload.get("height_in", 11))
            with sync_playwright() as p:
                browser = p.chromium.launch()
                try:
                    page = browser.new_page()
                    # "Close but not quite" -- browser preview vs exported PDF
                    # mismatch (hero diagonal-stripe pattern rendering at a
                    # visibly different scale, title font falling back to a
                    # generic serif instead of the chosen Google Font).
                    # Root cause #1: page.new_page() defaults to a 1280x720
                    # viewport, completely unrelated to the actual physical
                    # page.pdf() size requested below -- Chromium's print
                    # pipeline reflows/rescales the page to fit the target
                    # physical dimensions, which is exactly the kind of
                    # mismatch that makes absolute-px patterns (the 10px/20px
                    # stripe repeat) and font metrics look "zoomed" compared
                    # to how the live browser (viewport == its own window
                    # size, not the print page size) shows the same CSS.
                    # Matching the viewport to the EXACT pixel size of the
                    # target page at 96 DPI (this app's own DPI constant, see
                    # app.js) makes Chromium lay out the HTML at 1:1 with
                    # what's being printed -- no implicit rescale at all.
                    DPI = 96
                    page.set_viewport_size({"width": round(width_in * DPI), "height": round(height_in * DPI)})
                    page.set_content(html, wait_until="networkidle", timeout=30000)
                    # Root cause #2: @font-face WOFF files for Google Fonts
                    # are fetched lazily at LAYOUT time (when text using that
                    # font first needs to paint), not eagerly when the <link>
                    # CSS itself loads -- "networkidle" above can resolve
                    # before that secondary fetch even starts, so the PDF
                    # sometimes got generated before the real font arrived
                    # and silently fell back to the browser's generic serif.
                    # document.fonts.ready is the standard, guaranteed-correct
                    # wait for "every font this page's CSS needed has finished
                    # loading", regardless of fetch timing.
                    page.evaluate("document.fonts.ready.then(() => true)")
                    page.emulate_media(media="print")
                    pdf_bytes = page.pdf(
                        width=f"{width_in}in", height=f"{height_in}in",
                        margin={"top": "0in", "right": "0in", "bottom": "0in", "left": "0in"},
                        print_background=True,
                    )
                finally:
                    browser.close()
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
    # the Playwright export call, which can take a couple seconds) without
    # one slow request blocking everyone else — needed once this is public.
    allow_reuse_address = True
    daemon_threads = True

if __name__ == "__main__":
    with ReusableTCPServer((HOST, PORT), SmartCacheHandler) as httpd:
        print(f"Serving (smart-cache) on {HOST}:{PORT} (weasyprint export: {HAVE_WEASYPRINT}, playwright export: {HAVE_PLAYWRIGHT})")
        httpd.serve_forever()
