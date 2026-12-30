import http.client
import ipaddress
import json
import os
import re
import ssl
import subprocess
import sys
import threading
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PORT = 18753
LOCAL = f'http://127.0.0.1:{PORT}'
KEY_FILE = Path.home() / '.config' / 'mobius-1-flash' / 'api_key'
KEY = input().strip() if '--stdin' in sys.argv else os.getenv('VLLM_SR_API_KEY', '')
if not KEY and KEY_FILE.is_file():
    KEY = KEY_FILE.read_text(encoding='utf-8').strip()
TLS = ssl.create_default_context(cafile='/etc/ssl/cert.pem' if sys.platform == 'darwin' else None)
FILES = {
    '/': 'text/html; charset=utf-8',
    '/app.js': 'text/javascript',
    '/style.css': 'text/css',
    '/example.json': 'application/json',
    '/elephants.jpg': 'image/jpeg',
    '/elk.mp4': 'video/mp4',
    '/lost-cat.pdf': 'application/pdf',
    '/mobius_localize_warehouse.png': 'image/png',
    '/mobius_localize_road.png': 'image/png',
    '/mobius_track_vehicle.mp4': 'video/mp4',
    '/mobius_track_ball.mp4': 'video/mp4',
}


def lan_interface():
    def output(*args):
        return subprocess.check_output(args, text=True).strip()

    route = output('/sbin/route', '-n', 'get', 'default')
    match = re.search(r'interface:\s+(en\d+)\b', route)
    if not match:
        return None
    device = match[1]
    ip = output('/usr/sbin/ipconfig', 'getifaddr', device)
    mask = output('/usr/sbin/ipconfig', 'getoption', device, 'subnet_mask')
    interface = ipaddress.IPv4Interface(f'{ip}/{mask}')
    for private in ('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'):
        if interface.network.subnet_of(ipaddress.IPv4Network(private)):
            return interface
    return None


class Desk(BaseHTTPRequestHandler):
    timeout = 30

    def allowed(self):
        ip, port = self.server.server_address
        host = f'{ip}:{port}'
        return (ipaddress.ip_address(self.client_address[0]) in self.server.network
                and self.headers.get('Host') == host
                and (self.command == 'GET' or self.headers.get('Origin') == 'http://' + host))

    def reply(self, code, body, mime='application/json'):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(code)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self' data: blob:; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not self.allowed():
            return self.reply(403, {})
        if self.path == '/status':
            return self.reply(200, {'key': bool(KEY), 'lan': self.server.lan})
        path = ROOT / ('index.html' if self.path == '/' else self.path[1:])
        if self.path not in FILES or not path.is_file():
            return self.reply(404, {})
        self.reply(200, path.read_bytes(), FILES[self.path])

    def do_POST(self):
        if (not self.allowed()
                or self.headers.get_content_type() != 'application/json' or self.path not in ('/systemone', '/decisions')):
            return self.reply(403, {})
        key = KEY
        if not self.server.lan:
            key = self.headers.get('X-Key') or KEY
        if not re.fullmatch(r'sk-vsr-[a-zA-Z0-9_-]+', key):
            return self.reply(401, {'message': '请检查密钥格式'})
        try:
            n = int(self.headers.get('Content-Length', '0'))
            if not 0 < n <= 48 * 1024**2:
                return self.reply(413, {})
            body = self.rfile.read(n)
            data = json.loads(body)
            if not isinstance(data, dict) or data.get('model') != 'vllm-sr/mobius-1-flash':
                return self.reply(400, {})
        except ValueError:
            return self.reply(400, {})
        conn = http.client.HTTPSConnection('app.vllm-sr.ai', context=TLS, timeout=60)
        try:
            conn.request('POST', '/v1' + self.path, body, {'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
            response = conn.getresponse()
            result = response.read()
            json.loads(result)
            self.reply(response.status, result)
        except (OSError, ValueError, http.client.HTTPException):
            self.reply(502, {'message': '无法获取官方接口响应，请检查网络后重试。'})
        finally:
            conn.close()


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', PORT), Desk)
    server.network = ipaddress.IPv4Network('127.0.0.1/32')
    server.lan = False
    print('本机：', LOCAL, flush=True)
    if '--lan' in sys.argv:
        try:
            interface = lan_interface()
            if not interface:
                raise ValueError('未找到可共享的私有网络')
            shared = ThreadingHTTPServer((str(interface.ip), PORT), Desk)
            shared.network = interface.network
            shared.lan = True
            threading.Thread(target=shared.serve_forever, daemon=True).start()
            print(f'局域网免密访问：http://{interface.ip}:{PORT} （仅 {interface.network}，共享额度）', flush=True)
        except (ValueError, OSError, subprocess.CalledProcessError) as exc:
            print('未启用局域网共享，仅本机可用：', exc, flush=True)
    if '--open' in sys.argv:
        webbrowser.open(LOCAL)
    server.serve_forever()
