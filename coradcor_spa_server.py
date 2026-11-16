from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import os

DIST_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'dist')
PORT = int(os.environ.get('PORT', '4174'))


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIST_DIR, **kwargs)

    def do_GET(self):
        request_path = self.path.split('?', 1)[0].split('#', 1)[0]
        fs_path = self.translate_path(request_path)
        if os.path.exists(fs_path) or request_path.startswith('/assets/'):
            return super().do_GET()
        self.path = '/index.html'
        return super().do_GET()


ThreadingHTTPServer(('127.0.0.1', PORT), Handler).serve_forever()
