#!/usr/bin/env python3
"""
pdf_export_regression_check.py — automated check for the "mostly-blank page"
class of PDF export bug documented in the cables-and-crochet-ops skill.

That bug's real-world signature (confirmed via manual page-by-page visual
inspection) is: a non-final page whose content ends far above the bottom of
the page, with the content that should have flowed into that space instead
pushed onto the next page. This script quantifies that automatically instead
of requiring a human to eyeball every rasterized page on every release.

Usage:
    .venv/bin/python3 scripts/pdf_export_regression_check.py path/to/file.pdf

Exit code 0 = clean, 1 = one or more pages flagged.

Requires: poppler-utils (pdftoppm, already installed system-wide) + Pillow
(already in .venv).
"""
import sys
import os
import subprocess
import tempfile
from PIL import Image

# Flag a page if more than this fraction of its height, measured from the
# lowest row containing any non-white pixel down to the bottom edge, is
# blank. 0.55 was picked empirically: the confirmed real bug case had the
# content ending around 35-40% down the page (i.e. ~60-65% blank below it);
# ordinary pages with a naturally short last section of content on an
# otherwise full page rarely exceed ~40-45% blank below their last line.
BLANK_THRESHOLD = 0.55
WHITE_TOL = 8  # per-channel tolerance for "near white" background
SAMPLE_STRIDE = 4  # check every Nth pixel per row for speed


def find_last_content_row(img):
    px = img.load()
    w, h = img.size
    for y in range(h - 1, -1, -1):
        for x in range(0, w, SAMPLE_STRIDE):
            r, g, b = px[x, y][:3]
            if not (r > 255 - WHITE_TOL and g > 255 - WHITE_TOL and b > 255 - WHITE_TOL):
                return y
    return 0


def check(pdf_path, dpi=80):
    with tempfile.TemporaryDirectory() as td:
        prefix = os.path.join(td, "p")
        subprocess.run(
            ["pdftoppm", "-png", "-r", str(dpi), pdf_path, prefix],
            check=True, capture_output=True,
        )
        pages = sorted(f for f in os.listdir(td) if f.endswith(".png"))
        n = len(pages)
        results = []
        for i, fname in enumerate(pages):
            img = Image.open(os.path.join(td, fname)).convert("RGB")
            h = img.size[1]
            last_row = find_last_content_row(img)
            blank_frac = (h - last_row) / h
            is_last_page = i == n - 1
            flagged = blank_frac > BLANK_THRESHOLD and not is_last_page
            results.append({
                "page": i + 1,
                "blank_fraction_below_content": round(blank_frac, 3),
                "flagged": flagged,
            })
        return results


def main():
    if len(sys.argv) != 2:
        print(f"usage: {sys.argv[0]} path/to/file.pdf", file=sys.stderr)
        sys.exit(2)
    results = check(sys.argv[1])
    bad = [r for r in results if r["flagged"]]
    for r in results:
        mark = "FLAG" if r["flagged"] else "ok"
        print(f"page {r['page']}: blank-below-content={r['blank_fraction_below_content']:.0%} [{mark}]")
    if bad:
        print(f"\n{len(bad)} page(s) flagged: likely premature forced page-break "
              f"(mostly blank, not the final page). Check state.content.blocks for a "
              f"stray {{type:'pagebreak', auto:true}} before the block that jumped pages "
              f"(see cables-and-crochet-ops skill) before assuming it's a CSS/engine bug.")
        sys.exit(1)
    print("\nNo suspiciously blank non-final pages found.")
    sys.exit(0)


if __name__ == "__main__":
    main()
