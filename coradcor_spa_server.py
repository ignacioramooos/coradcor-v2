from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import os

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        request_path = self.path.split('?', 1)[0].split('#', 1)[0]
        fs_path = self.translate_path(request_path)
        if os.path.exists(fs_path) or request_path.startswith('/assets/'):
            return super().do_GET()
        self.path = '/index.html'
        return super().do_GET()

ThreadingHTTPServer(('127.0.0.1', 4174), Handler).serve_forever()
