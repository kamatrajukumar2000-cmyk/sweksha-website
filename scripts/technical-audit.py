#!/usr/bin/env python3
"""Non-blocking technical inventory for public SWEKSHA HTML pages.

This script reports metadata and analytics coverage gaps without changing site files.
It intentionally does not fail CI for pre-existing gaps.
"""
from pathlib import Path
from html.parser import HTMLParser
import re

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = {
    "admin-dashboard.html", "jobs-admin.html", "marketplace-admin.html",
    "image-viewer.html", "google4628ca05e1abb52e.html",
}
PUBLIC_DIRS = ("teacher",)
TRACKING_IDS = ("GTM-MFFXFFRJ", "G-BS07RECY42", "G-RR0TN11ECY")

class HeadParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_head = False
        self.title = False
        self.title_text = ""
        self.meta = []
        self.canonical = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "head":
            self.in_head = True
        if not self.in_head:
            return
        if tag == "title":
            self.title = True
        if tag == "meta":
            self.meta.append(a)
        if tag == "link" and a.get("rel", "").lower() == "canonical":
            self.canonical.append(a.get("href", ""))
    def handle_endtag(self, tag):
        if tag == "title":
            self.title = False
        if tag == "head":
            self.in_head = False
    def handle_data(self, data):
        if self.title:
            self.title_text += data.strip()

pages = []
for path in sorted(ROOT.rglob("*.html")):
    rel = path.relative_to(ROOT).as_posix()
    if ".git" in path.parts or rel in EXCLUDED or "/admin/" in rel:
        continue
    if rel.startswith("teacher/") or path.parent == ROOT:
        pages.append((rel, path))

print("SWEKSHA non-blocking technical inventory")
print(f"Public candidate HTML pages scanned: {len(pages)}")
missing_title, missing_description, missing_canonical, missing_tracking = [], [], [], []
for rel, path in pages:
    raw = path.read_text(encoding="utf-8", errors="replace")
    parser = HeadParser()
    try:
        parser.feed(raw)
    except Exception:
        pass
    descriptions = [m.get("content", "").strip() for m in parser.meta if m.get("name", "").lower() == "description"]
    if not parser.title_text.strip():
        missing_title.append(rel)
    if not any(descriptions):
        missing_description.append(rel)
    if not parser.canonical:
        missing_canonical.append(rel)
    has_shared_analytics_loader = 'src="/analytics.js"' in raw.lower() or "src='/analytics.js'" in raw.lower()
    if not any(token in raw for token in TRACKING_IDS) and not has_shared_analytics_loader:
        missing_tracking.append(rel)

for label, items in (
    ("Missing title", missing_title),
    ("Missing meta description", missing_description),
    ("Missing canonical", missing_canonical),
    ("No known GA4/GTM ID in source", missing_tracking),
):
    print(f"\\n{label}: {len(items)}")
    for item in items:
        print(f"  - {item}")

print("\\nInventory complete. Findings are informational; no files were modified.")
