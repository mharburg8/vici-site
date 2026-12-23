#!/usr/bin/env python3
"""Local preview of the site with a Feedback tool. Only on this Mac: the live pages never load it.

  python3 dev.py               serve http://localhost:8090 with the Feedback button
  python3 dev.py list          list notes (* = open)
  python3 dev.py show ID       print one note in full
  python3 dev.py done ID       mark a note handled (its pin disappears)
  python3 dev.py reopen ID     mark it open again
  python3 dev.py pull          copy notes left on the live site (signed-in /admin/ view) into feedback/

Notes are JSON files in feedback/ (git-ignored). Port 8090 is the one the signup and demo forms already allow.
Live notes get the next local number and keep their live number as "remote_id"; done/reopen on one of them also
updates the live site. pull needs the site address and the Access service token, kept in the macOS Keychain
(see docs/ADMIN_FEEDBACK_SETUP.md): never in this folder or in git.
"""
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
NOTES = ROOT / "feedback"
PORT = 8090
TOOL = ROOT / "dev-feedback.js"
INJECT = b'<script src="/__dev/feedback.js" defer></script>\n</body>'
MAX_BODY = 64 * 1024
KINDS = {"text", "look", "move", "bug", "idea"}


def _notes():
    NOTES.mkdir(exist_ok=True)
    out = []
    for p in sorted(NOTES.glob("*.json"), key=lambda p: int(p.stem) if p.stem.isdigit() else 0):
        try:
            out.append(json.loads(p.read_text()))
        except (OSError, ValueError):
            pass
    return out


def _next_id():
    ids = [int(p.stem) for p in NOTES.glob("*.json") if p.stem.isdigit()]
    return max(ids, default=0) + 1


def _clip(v, n):
    return v[:n] if isinstance(v, str) else ""


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def log_message(self, fmt, *args):
        if "/__dev/" in (args[0] if args else ""):
            return
        super().log_message(fmt, *args)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def _send(self, code, body, ctype="application/json"):
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def _same_origin(self):
        origin = self.headers.get("Origin", "")
        return origin in (f"http://localhost:{PORT}", f"http://127.0.0.1:{PORT}")

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/__dev/feedback.js":
            return self._send(200, TOOL.read_bytes(), "text/javascript; charset=utf-8")
        if path == "/__dev/notes":
            return self._send(200, [n for n in _notes() if n.get("status") == "open"])
        if path.startswith("/feedback/") or path.startswith("/__dev/"):
            return self._send(404, {"error": "not found"})
        file = ROOT / path.lstrip("/")
        if path.endswith("/"):
            file = file / "index.html"
        if file.suffix == ".html" and file.is_file() and ROOT in file.resolve().parents:
            html = file.read_bytes()
            html = html.replace(b"</body>", INJECT, 1) if b"</body>" in html else html + INJECT
            return self._send(200, html, "text/html; charset=utf-8")
        return super().do_GET()

    def do_POST(self):
        if urlparse(self.path).path != "/__dev/feedback":
            return self._send(404, {"error": "not found"})
        if not self._same_origin():
            return self._send(403, {"error": "only this preview can save notes"})
        size = int(self.headers.get("Content-Length") or 0)
        if not 0 < size <= MAX_BODY:
            return self._send(413, {"error": "note too large"})
        try:
            data = json.loads(self.rfile.read(size))
        except ValueError:
            return self._send(400, {"error": "bad JSON"})
        note = _clip(data.get("note"), 4000).strip()
        new_text = _clip(data.get("new_text"), 4000)
        kind = data.get("kind") if data.get("kind") in KINDS else "idea"
        if not note and not new_text.strip():
            return self._send(400, {"error": "write what to change"})
        el = data.get("element") if isinstance(data.get("element"), dict) else None
        record = {
            "id": _next_id(),
            "status": "open",
            "at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "page": _clip(data.get("page"), 200),
            "kind": kind,
            "note": note,
            "new_text": new_text if kind == "text" else "",
            "viewport": _clip(data.get("viewport"), 20),
            "element": None if not el else {
                "selector": _clip(el.get("selector"), 600),
                "section": _clip(el.get("section"), 100),
                "tag": _clip(el.get("tag"), 20),
                "text": _clip(el.get("text"), 1000),
                "html": _clip(el.get("html"), 1500),
            },
        }
        NOTES.mkdir(exist_ok=True)
        (NOTES / f"{record['id']}.json").write_text(json.dumps(record, indent=2))
        return self._send(201, {"id": record["id"]})


KEYCHAIN = "vici-site-feedback"


def _keychain(account):
    try:
        out = subprocess.run(["security", "find-generic-password", "-s", KEYCHAIN, "-a", account, "-w"],
                             capture_output=True, text=True, check=True)
        return out.stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return ""


def _remote():
    """(site, client_id, client_secret) from the environment or the Keychain; exits with help if missing."""
    site = os.environ.get("VICI_SITE_URL") or _keychain("site-url")
    cid = os.environ.get("VICI_FEEDBACK_CLIENT_ID") or _keychain("client-id")
    secret = os.environ.get("VICI_FEEDBACK_CLIENT_SECRET") or _keychain("client-secret")
    if not (site and cid and secret):
        sys.exit("Live feedback isn't set up on this Mac yet: see docs/ADMIN_FEEDBACK_SETUP.md (step 6).")
    site = site.rstrip("/")
    if not site.startswith("https://"):
        sys.exit("The site address must start with https://")
    return site, cid, secret


def _call(method, path, body=None):
    site, cid, secret = _remote()
    req = urllib.request.Request(site + path, method=method,
                                 data=None if body is None else json.dumps(body).encode(),
                                 headers={"CF-Access-Client-Id": cid, "CF-Access-Client-Secret": secret,
                                          "X-Vici-Feedback": "1", "Content-Type": "application/json",
                                          "Accept": "application/json", "User-Agent": "vici-site-dev/1"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            raw = r.read()
    except urllib.error.HTTPError as e:
        sys.exit(f"The live site said {e.code}. Check the service token and the Access policy (setup guide step 4).")
    except urllib.error.URLError as e:
        sys.exit(f"Couldn't reach the live site: {e.reason}")
    try:
        return json.loads(raw)
    except ValueError:
        sys.exit("The live site didn't answer with notes (probably the Access sign-in page): check the service token.")


def _merge(remote_notes):
    """Add new live notes to feedback/ and refresh the status of ones already here. Returns (added, updated)."""
    NOTES.mkdir(exist_ok=True)
    local = {n["remote_id"]: n for n in _notes() if n.get("remote_id") is not None}
    added = updated = 0
    for rn in remote_notes:
        if not isinstance(rn, dict) or not isinstance(rn.get("id"), int):
            continue
        mine = local.get(rn["id"])
        if mine is None:
            rec = {**rn, "id": _next_id(), "remote_id": rn["id"], "source": "live"}
            (NOTES / f"{rec['id']}.json").write_text(json.dumps(rec, indent=2))
            added += 1
        elif mine.get("status") != rn.get("status"):
            mine["status"] = rn.get("status")
            (NOTES / f"{mine['id']}.json").write_text(json.dumps(mine, indent=2))
            updated += 1
    return added, updated


def _set_status(nid, status):
    p = NOTES / f"{nid}.json"
    if not p.is_file():
        sys.exit(f"No note {nid}")
    rec = json.loads(p.read_text())
    if rec.get("remote_id") is not None:
        _call("POST", f"/admin/api/notes/{int(rec['remote_id'])}/status", {"status": status})
    rec["status"] = status
    p.write_text(json.dumps(rec, indent=2))
    print(f"#{nid} {status}" + (" (live site updated too)" if rec.get("remote_id") is not None else ""))


def main(argv):
    cmd = argv[0] if argv else "serve"
    if cmd == "serve":
        srv = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
        print(f"Preview with Feedback: http://localhost:{PORT}  (Ctrl+C to stop)")
        try:
            srv.serve_forever()
        except KeyboardInterrupt:
            pass
    elif cmd == "list":
        notes = _notes()
        if not notes:
            print("No notes yet.")
        for n in notes:
            mark = "*" if n.get("status") == "open" else " "
            where = (n.get("element") or {}).get("section") or "whole page"
            text = re.sub(r"\s+", " ", n.get("note") or "(new text) " + n.get("new_text", ""))[:80]
            live = "live" if n.get("remote_id") is not None else "    "
            print(f"{mark} #{n['id']:<3} {live} {n.get('page', ''):<20} {where:<12} {n.get('kind', ''):<5} {text}")
    elif cmd == "show" and len(argv) > 1:
        p = NOTES / f"{argv[1]}.json"
        print(p.read_text() if p.is_file() else f"No note {argv[1]}")
    elif cmd == "pull":
        notes = _call("GET", "/admin/api/notes?all=1")
        if not isinstance(notes, list):
            sys.exit("Unexpected answer from the live site.")
        added, updated = _merge(notes)
        print(f"{added} new note(s) from the live site, {updated} updated. Run: python3 dev.py list")
    elif cmd in ("done", "reopen") and len(argv) > 1:
        _set_status(argv[1], "done" if cmd == "done" else "open")
    else:
        print(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
