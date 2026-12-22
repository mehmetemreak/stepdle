#!/usr/bin/env python3
"""Zero-dependency headless browser runner for tests/test.html."""

import functools
import html
import http.server
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def find_browser():
    candidates = [
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        shutil.which("chrome"),
        shutil.which("google-chrome"),
        shutil.which("msedge"),
        shutil.which("chromium"),
    ]
    for path in candidates:
        if path and os.path.exists(path):
            return path
    return None


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")

    browser = find_browser()
    if not browser:
        print("ERROR: No Chromium-based browser found (Chrome/Edge).", file=sys.stderr)
        return 2

    handler = functools.partial(QuietHandler, directory=REPO_ROOT)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()

    profile_dir = tempfile.mkdtemp(prefix="tiptoe-tests-")
    url = f"http://127.0.0.1:{port}/tests/test.html"
    cmd = [
        browser,
        "--headless=new",
        f"--user-data-dir={profile_dir}",
        "--disable-gpu",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-extensions",
        "--virtual-time-budget=180000",
        "--dump-dom",
        url,
    ]

    try:
        proc = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=120,
        )
    except subprocess.TimeoutExpired:
        print("ERROR: Headless browser timed out after 120s.", file=sys.stderr)
        return 2
    finally:
        server.shutdown()
        server.server_close()
        shutil.rmtree(profile_dir, ignore_errors=True)

    if proc.returncode != 0:
        print(f"ERROR: Browser exited {proc.returncode}:\n{proc.stderr}", file=sys.stderr)
        return 2

    match = re.search(r'<pre id="test-json">(.*?)</pre>', proc.stdout, re.DOTALL)
    if not match:
        print('ERROR: Could not find <pre id="test-json"> in DOM dump.', file=sys.stderr)
        if proc.stderr.strip():
            print(proc.stderr.strip(), file=sys.stderr)
        return 2

    raw_json = html.unescape(match.group(1)).strip()
    if not raw_json:
        print('ERROR: <pre id="test-json"> was empty (tests did not finish).', file=sys.stderr)
        return 2

    try:
        data = json.loads(raw_json)
    except json.JSONDecodeError as exc:
        print(f"ERROR: Invalid JSON in test-json: {exc}\n{raw_json}", file=sys.stderr)
        return 2

    for r in data.get("results", []):
        status = "PASS" if r.get("ok") else "FAIL"
        print(f"[{status}] {r.get('name')}")
        if r.get("error"):
            print(f"       {r.get('error')}")

    passed = data.get("passed", 0)
    failed = data.get("failed", 0)
    total = data.get("total", 0)
    complete = data.get("complete", True)
    suffix = "" if complete else " (INCOMPLETE)"
    print(f"\nSummary: {passed}/{total} passed, {failed} failed{suffix}")
    return 0 if complete and failed == 0 and passed == total and total > 0 else 1


if __name__ == "__main__":
    sys.exit(main())
