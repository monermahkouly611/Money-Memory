#!/usr/bin/env python3
"""Local harness for scanning a video FILE with FrameLab.

    python3 serve.py --video /path/to/clip.mp4 --out /path/to/scan-output [--port 4320]
    python3 serve.py --static /path/to/dir --out /path/to/output   # extra pages under /static/

Then open http://127.0.0.1:<port>/ in a browser the agent can drive (built-in
browser pane or Claude in Chrome). The page plays the file in a <video>, already
has FrameLab loaded, and FrameLab.saveSheet()/saveFrame()/saveJSON() write PNG/JSON
files into --out.

- Binds to 127.0.0.1 only. Serves exactly one video file plus the harness; nothing else
  on disk is reachable.
- Supports HTTP Range requests, which browsers need for seeking in mp4/webm.
- Standard library only.
"""
import argparse
import base64
import json
import mimetypes
import os
import re
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
HARNESS = os.path.join(HERE, "..", "assets", "harness.html")
LAB = os.path.join(HERE, "frame_lab.js")
SAFE_NAME = re.compile(r"^[\w.\-]{1,120}$")


def make_handler(video_path, out_dir: str, static_dir=None):
    vtype = (mimetypes.guess_type(video_path)[0] if video_path else None) or "video/mp4"

    class H(BaseHTTPRequestHandler):
        def log_message(self, *_):  # keep the console quiet
            pass

        def _send(self, code, body: bytes, ctype="text/plain; charset=utf-8", extra=None):
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)

        def do_HEAD(self):
            self.do_GET()

        def do_GET(self):
            path = self.path.split("?")[0]
            if path in ("/", "/index.html"):
                return self._send(200, open(HARNESS, "rb").read(), "text/html; charset=utf-8")
            if path == "/frame_lab.js":
                # Served only to the harness page. Third-party pages can't fetch it (their CSP and
                # Chrome's private-network rules block localhost), so inject frame_lab.min.js there.
                return self._send(200, open(LAB, "rb").read(), "text/javascript; charset=utf-8")
            if path == "/video" and video_path:
                return self._video()
            if static_dir and path.startswith("/static/"):
                name = path[len("/static/"):]
                full = os.path.realpath(os.path.join(static_dir, name))
                if full.startswith(os.path.realpath(static_dir) + os.sep) and os.path.isfile(full):
                    ctype = mimetypes.guess_type(full)[0] or "application/octet-stream"
                    return self._send(200, open(full, "rb").read(), ctype)
            return self._send(404, b"not found")

        def _video(self):
            size = os.path.getsize(video_path)
            rng = self.headers.get("Range")
            start, end = 0, size - 1
            if rng:
                m = re.match(r"bytes=(\d*)-(\d*)", rng)
                if m:
                    if m.group(1):
                        start = int(m.group(1))
                        end = int(m.group(2)) if m.group(2) else size - 1
                    else:  # suffix range: last N bytes
                        start = max(0, size - int(m.group(2)))
                end = min(end, size - 1)
                if start > end:
                    return self._send(416, b"", extra={"Content-Range": f"bytes */{size}"})
            with open(video_path, "rb") as f:
                f.seek(start)
                body = f.read(end - start + 1)
            extra = {"Accept-Ranges": "bytes"}
            if rng:
                extra["Content-Range"] = f"bytes {start}-{end}/{size}"
            return self._send(206 if rng else 200, body, vtype, extra)

        def do_POST(self):
            if self.path != "/__save":
                return self._send(404, b"not found")
            length = int(self.headers.get("Content-Length", "0"))
            if length > 60 * 1024 * 1024:
                return self._send(413, b"too large")
            try:
                req = json.loads(self.rfile.read(length))
                name, data = req["name"], req["data"]
                if not SAFE_NAME.match(name):
                    return self._send(400, b"bad file name")
                payload = base64.b64decode(data.split(",", 1)[1])
            except Exception as e:  # noqa: BLE001
                return self._send(400, f"bad request: {e}".encode())
            os.makedirs(out_dir, exist_ok=True)
            dest = os.path.join(out_dir, name)
            with open(dest, "wb") as f:
                f.write(payload)
            return self._send(200, f"saved {dest}".encode())

    return H


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--video")
    ap.add_argument("--static", help="optional folder served under /static/ (e.g. a test-video generator page)")
    ap.add_argument("--out", required=True)
    ap.add_argument("--port", type=int, default=4320)
    a = ap.parse_args()
    if not a.video and not a.static:
        sys.exit("give --video and/or --static")
    if a.video and not os.path.isfile(a.video):
        sys.exit(f"no such file: {a.video}")
    video = os.path.abspath(a.video) if a.video else None
    srv = ThreadingHTTPServer(("127.0.0.1", a.port), make_handler(video, os.path.abspath(a.out), a.static and os.path.abspath(a.static)))
    print(f"FrameLab harness on http://127.0.0.1:{a.port}/  video={a.video}  out={a.out}", flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
