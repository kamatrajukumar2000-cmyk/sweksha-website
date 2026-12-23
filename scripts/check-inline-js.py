from html.parser import HTMLParser
from pathlib import Path
import subprocess
import tempfile
import os
import sys

class InlineScriptParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.current = None
        self.scripts = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() != "script":
            return
        attrs = dict(attrs)
        script_type = (attrs.get("type") or "").split(";", 1)[0].strip().lower()
        if "src" in attrs or script_type in {"application/json", "application/ld+json", "importmap"}:
            return
        self.current = {"module": script_type == "module", "parts": []}

    def handle_data(self, data):
        if self.current is not None:
            self.current["parts"].append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "script" and self.current is not None:
            source = "".join(self.current["parts"])
            if source.strip():
                self.scripts.append((self.current["module"], source))
            self.current = None

event = os.environ.get("GITHUB_EVENT_NAME", "")
ref = os.environ.get("GITHUB_REF", "")
if event == "push" and ref == "refs/heads/main":
    pages = sorted(p for p in Path(".").rglob("*") if p.is_file() and p.suffix.lower() in {".html", ".htm"} and ".git" not in p.parts)
else:
    changed = subprocess.run(
        ["git", "diff", "--name-only", "origin/main...HEAD"],
        check=True, text=True, capture_output=True
    ).stdout.splitlines()
    pages = [Path(name) for name in changed if name.lower().endswith((".html", ".htm")) and Path(name).is_file()]

failures = []
checked = 0
for page in pages:
    parser = InlineScriptParser()
    try:
        parser.feed(page.read_text(encoding="utf-8"))
        parser.close()
    except Exception as exc:
        failures.append(f"{page}: HTML parsing failed: {exc}")
        continue

    for index, (is_module, source) in enumerate(parser.scripts, start=1):
        suffix = ".mjs" if is_module else ".js"
        try:
            with tempfile.NamedTemporaryFile("w", suffix=suffix, encoding="utf-8") as temp:
                temp.write(source)
                temp.flush()
                result = subprocess.run(["node", "--check", temp.name], text=True, capture_output=True)
            if result.returncode:
                failures.append(f"{page} inline script {index}: {result.stderr.strip()}")
            else:
                checked += 1
        except OSError as exc:
            failures.append(f"{page} inline script {index}: {exc}")

print(f"Checked {checked} inline JavaScript block(s) across {len(pages)} changed HTML page(s).")
if failures:
    print("\n".join("ERROR: " + item for item in failures), file=sys.stderr)
    sys.exit(1)
