#!/usr/bin/env python3
"""Static server for local dev — like `python3 -m http.server` but uncacheable,
so edited sprites/chapters always show up on plain reload."""
import http.server
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8641


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, *args):
        pass


http.server.ThreadingHTTPServer(("127.0.0.1", PORT), NoCacheHandler).serve_forever()
