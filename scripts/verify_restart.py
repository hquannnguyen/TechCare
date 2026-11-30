"""Verify logout survives restarting the backend. Use a test database only.
1. python scripts/verify_restart.py prepare
2. Restart backend against the SAME test database.
3. python scripts/verify_restart.py assert
The temporary token file is removed after successful verification.
"""
import json
import pathlib
import sys
import urllib.error
import urllib.request

base = 'http://localhost:8081/api'
state = pathlib.Path(__file__).resolve().parents[1] / '.build' / 'restart-check.json'

def request(method, path, body=None, token=None):
    headers = {'Content-Type':'application/json'}
    if token: headers['Authorization'] = 'Bearer ' + token
    req = urllib.request.Request(base+path, data=None if body is None else json.dumps(body).encode(), headers=headers, method=method)
    try: response = urllib.request.urlopen(req, timeout=20)
    except urllib.error.HTTPError as e: response = e
    raw = response.read()
    return response.status, json.loads(raw) if raw else None

if sys.argv[1] == 'prepare':
    status, auth = request('POST','/auth/login',{'email':'tech@techcare.vn','password':'123456'})
    assert status == 200
    token = auth['accessToken']
    assert request('POST','/auth/logout',token=token)[0] == 200
    assert request('GET','/users/me',token=token)[0] == 401
    state.parent.mkdir(exist_ok=True)
    state.write_text(json.dumps({'revoked':token}),encoding='utf-8')
    print('Prepared revoked token. Restart test backend, then run assert.')
elif sys.argv[1] == 'assert':
    token = json.loads(state.read_text(encoding='utf-8'))['revoked']
    assert request('GET','/users/me',token=token)[0] == 401
    state.unlink()
    report = pathlib.Path(__file__).resolve().parents[1] / 'docs' / 'restart-verification.txt'
    report.write_text('PASS: Token revoked before backend restart remains rejected with HTTP 401 after restart.\n',encoding='utf-8')
    print(report.read_text(encoding='utf-8'))
else:
    raise SystemExit('Expected prepare or assert')
