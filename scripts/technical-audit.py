#!/usr/bin/env python3
"""Non-blocking technical inventory for public SWEKSHA HTML pages.

This script reports metadata and analytics coverage gaps without changing site files.
It intentionally does not fail CI for pre-existing gaps.
"""
from pathlib import Path
from html.parser import HTMLParser
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = {
    "admin-dashboard.html", "jobs-admin.html", "marketplace-admin.html",
    "image-viewer.html", "google4628ca05e1abb52e.html",
    "sweksha-rnd-assistant.html", "ai-business-manager.html",
    "cvd-machine.jpg.html", "sweksha-ai.html",
    # Internal tools and QR redirect are not public SEO landing pages.
    "jewellery-admin.html", "organic-growth.html", "sales-operations.html",
    "service-desk.html", "service-job-cards.html", "qr/index.html",
}
PUBLIC_DIRS = ("teacher",)
TRACKING_IDS = ("G-BS07RECY42",)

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

# Some gallery assets are intentionally stored in ZIP archives and extracted
# only during the GitHub Pages build. Count those paths as deployable assets so
# the source-tree audit does not report false broken references.
ARCHIVE_EXTRACTIONS = (
    ("assets/jewellery/collection-06/SWEKSHA-Collection-06-Designs.zip", "assets/jewellery/collection-06"),
    ("assets/jewellery/SWEKSHA-Collection-07-Designs (1).zip", "assets/jewellery/collection-07"),
)
ARCHIVE_BACKED_PATHS = set()
for archive_name, destination in ARCHIVE_EXTRACTIONS:
    archive_path = ROOT / archive_name
    if archive_path.is_file():
        try:
            with zipfile.ZipFile(archive_path) as archive:
                for member in archive.namelist():
                    if member and not member.endswith("/"):
                        ARCHIVE_BACKED_PATHS.add((Path(destination) / member).as_posix())
        except zipfile.BadZipFile:
            print(f"WARNING: Could not inspect asset archive: {archive_name}")

pages = []
for path in sorted(ROOT.rglob("*.html")):
    rel = path.relative_to(ROOT).as_posix()
    if any(part.startswith(".") for part in path.parts) or rel in EXCLUDED or "/admin/" in rel:
        continue
    if rel.startswith("teacher/"):
        continue
    # Scan every public HTML page, including nested public routes, while keeping
    # private/admin directories out of the public technical inventory.
    if any(part.lower() in {"admin", "admins", "private"} for part in path.parts):
        continue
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
    # Also recognise page-local analytics loaders such as teacher/analytics.js.
    # The HTML may only reference the script; the GA4 ID lives inside that file.
    local_analytics = False
    script_sources = re.findall(r"""<script\b[^>]*\bsrc=["']([^"']+)["']""", raw, flags=re.IGNORECASE)
    for src in script_sources:
        clean_src = src.split("?", 1)[0]
        if clean_src.startswith(("http://", "https://", "//")):
            continue
        candidate = ROOT / clean_src.lstrip("/") if clean_src.startswith("/") else path.parent / clean_src
        if candidate.is_file():
            script_text = candidate.read_text(encoding="utf-8", errors="replace")
            if any(token in script_text for token in TRACKING_IDS):
                local_analytics = True
                break
    has_shared_analytics = "sweksha-analytics.js" in raw
    if not has_shared_analytics and not local_analytics and not any(token in raw for token in TRACKING_IDS):
        missing_tracking.append(rel)

for label, items in (
    ("Missing title", missing_title),
    ("Missing meta description", missing_description),
    ("Missing canonical", missing_canonical),
    ("No primary GA4 tag or shared analytics script", missing_tracking),
):
    print(f"\n{label}: {len(items)}")
    for item in items:
        print(f"  - {item}")

print("\nInventory complete. Findings are informational; no files were modified.")

# Additional non-blocking checks: duplicate titles, mixed GA4 IDs and broken local references.
from collections import defaultdict
from urllib.parse import urlparse, unquote

title_pages = defaultdict(list)
ga4_pages = defaultdict(set)
broken_local = []
for rel, path in pages:
    raw = path.read_text(encoding="utf-8", errors="replace")
    parser = HeadParser()
    try:
        parser.feed(raw)
    except Exception:
        pass
    title = " ".join(parser.title_text.split()).casefold()
    if title:
        # A page that canonically points to another URL is an intentional alias,
        # not a competing indexable page title (e.g. /cvd-problem-clinic/).
        canonical = parser.canonical[0] if parser.canonical else ""
        canonical_path = urlparse(canonical).path.rstrip("/") or "/"
        own_path = "/" + rel
        if rel == "index.html":
            own_path = "/"
        elif rel.endswith("/index.html"):
            own_path = "/" + rel[:-len("index.html")]
        if not canonical or canonical_path == own_path.rstrip("/") or (own_path == "/" and canonical_path == "/"):
            title_pages[title].append(rel)

    for measurement_id in re.findall(r"\bG-[A-Z0-9]{6,}\b", raw):
        ga4_pages[rel].add(measurement_id)

    # Resolve local links and assets without making network requests.
    refs = re.findall(r"""\b(?:href|src)=["']([^"'#]+)(?:#[^"']*)?["']""", raw, flags=re.IGNORECASE)
    for ref in refs:
        ref = ref.strip()
        if not ref or ref.startswith(("mailto:", "tel:", "javascript:", "data:", "blob:")):
            continue
        parsed = urlparse(ref)
        if parsed.scheme or parsed.netloc:
            continue
        target_path = unquote(parsed.path)
        if not target_path:
            continue
        if target_path.startswith("/"):
            candidate = ROOT / target_path.lstrip("/")
        else:
            candidate = path.parent / target_path
        if candidate.is_dir():
            candidate = candidate / "index.html"
        if not candidate.exists():
            try:
                candidate_rel = candidate.resolve(strict=False).relative_to(ROOT.resolve()).as_posix()
            except ValueError:
                candidate_rel = ""
            if candidate_rel not in ARCHIVE_BACKED_PATHS:
                broken_local.append((rel, ref))

duplicates = {title: files for title, files in title_pages.items() if len(files) > 1}
mixed_ga4 = {rel: sorted(ids) for rel, ids in ga4_pages.items() if len(ids) > 1}

print(f"\nDuplicate page titles: {len(duplicates)}")
for title, files in sorted(duplicates.items()):
    print(f"  - {title[:100]}: {', '.join(files)}")

print(f"\nPages containing multiple GA4 measurement IDs: {len(mixed_ga4)}")
for rel, ids in sorted(mixed_ga4.items()):
    print(f"  - {rel}: {', '.join(ids)}")

print(f"\nBroken local href/src references: {len(broken_local)}")
for rel, ref in broken_local[:100]:
    print(f"  - {rel}: {ref}")
if len(broken_local) > 100:
    print(f"  ... and {len(broken_local) - 100} more")
