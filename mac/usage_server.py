#!/usr/bin/env python3
"""Serves Claude plan usage to the phone, and opens the dashboard when that phone is plugged in. `--check` tests the parser, `--once` prints one reading."""
import glob, hmac, json, os, re, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8787
LABELS = {'session': 'Current session', 'week': 'Current week (all models)'}
lock = threading.Lock()
state = {'session': None, 'week': None, 'updated': None, 'error': None}
last_try = 0


def parse(text):
    out = {}
    for key, label in LABELS.items():
        m = re.search(re.escape(label) + r'(?:(?!Current )[^%]){0,80}?(\d+)% used(?:[^\n]*?resets\s+([^\n(]+))?', text, re.I)
        out[key] = {'percent': int(m[1]), 'resets': (m[2] or '').strip()} if m else None
    return out


def claude():
    # The desktop app moves its bundled CLI when it updates, so look it up each time.
    found = glob.glob(os.path.expanduser('~/Library/Application Support/Claude/claude-code*/*/claude.app/Contents/MacOS/claude'))
    if not found:
        raise RuntimeError('Claude app not found')
    return max(found, key=os.path.getmtime)


def read():
    r = subprocess.run([claude(), '-p', '/usage', '--output-format', 'json', '--no-session-persistence', '--setting-sources', ''],
                       cwd=ROOT, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=15)
    got = parse(json.loads(r.stdout)['result'])
    if not any(got.values()):
        raise RuntimeError('No limits returned, check Claude login')
    return got


def current():
    global last_try
    with lock:
        if time.time() - last_try > 300:
            last_try = time.time()
            try:
                state.update(read(), updated=int(time.time()), error=None)
            except RuntimeError as e:
                state['error'] = str(e)
            except Exception as e:
                print(repr(e), file=sys.stderr)
                state['error'] = 'Could not read usage'
        return dict(state)


def watch_phone(serial):
    adb = [os.path.join(ROOT, '.toolchain/sdk/platform-tools/adb'), '-s', serial]
    quiet = {'stdout': subprocess.DEVNULL, 'stderr': subprocess.DEVNULL}
    while True:
        # Both waits block until this exact phone comes or goes; other devices are ignored.
        if subprocess.run(adb + ['wait-for-usb-device'], **quiet).returncode == 0:
            subprocess.run(adb + ['shell', 'am', 'start', '-n', 'local.dashboard/.MainActivity'], **quiet)
            subprocess.run(adb + ['wait-for-usb-disconnect'], **quiet)
        time.sleep(3)


class Handler(BaseHTTPRequestHandler):
    timeout = 10

    def do_GET(self):
        if not hmac.compare_digest(self.path.encode(), b'/' + TOKEN.encode()):
            return self.send_error(404)
        body = json.dumps(current()).encode()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass  # the path holds the token


if __name__ == '__main__':
    if '--check' in sys.argv:
        a = parse('Current session: 28% used · 57m of 5h · resets Dec 22 at 5:30pm (Europe/X)\nCurrent week (all models): 82% used · day 6 of 7 · resets Dec 24 at 5am (Europe/X)')
        assert a == {'session': {'percent': 28, 'resets': 'Dec 22 at 5:30pm'}, 'week': {'percent': 82, 'resets': 'Dec 24 at 5am'}}, a
        b = parse('Current session: 0% used\nCurrent week (all models): 7% used · resets Dec 24')
        assert b == {'session': {'percent': 0, 'resets': ''}, 'week': {'percent': 7, 'resets': 'Dec 24'}}, b
        assert parse('Usage: 0 input') == {'session': None, 'week': None}
        print('ok')
    elif '--once' in sys.argv:
        print(json.dumps(current()))
    else:
        TOKEN = open(os.path.join(ROOT, '.token')).read().strip()
        SERIAL = open(os.path.join(ROOT, '.phone')).read().strip()
        threading.Thread(target=watch_phone, args=(SERIAL,), daemon=True).start()
        ThreadingHTTPServer(('', PORT), Handler).serve_forever()
