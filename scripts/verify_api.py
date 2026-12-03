"""Real HTTP + PostgreSQL verification. Run only against a disposable test database.
Usage: python scripts/verify_api.py --base http://localhost:8081/api
Creates unique fixture accounts/devices; never removes existing records.
"""
import argparse
import concurrent.futures
import datetime as dt
import json
import pathlib
import urllib.error
import urllib.request
import uuid

parser = argparse.ArgumentParser()
parser.add_argument('--base', default='http://localhost:8081/api')
args = parser.parse_args()
results = []

def call(method, path, body=None, token=None, content_type='application/json'):
    headers = {'Content-Type': content_type}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    request = urllib.request.Request(args.base + path, data=None if body is None else json.dumps(body).encode(), headers=headers, method=method)
    try:
        response = urllib.request.urlopen(request, timeout=20)
    except urllib.error.HTTPError as err:
        response = err
    raw = response.read()
    return response.status, json.loads(raw) if raw else None

def check(name, method, path, expected, body=None, token=None):
    status, payload = call(method, path, body, token)
    assert status == expected, f'{name}: expected {expected}, received {status}: {payload}'
    if status >= 400:
        assert isinstance(payload.get('fieldErrors'), dict), f'{name}: invalid fieldErrors'
        assert payload.get('error', '').isupper(), f'{name}: missing machine-readable error code'
        assert payload.get('message'), f'{name}: missing failure explanation'
    results.append(name)
    print('PASS', name)
    return payload

suffix = uuid.uuid4().hex[:10]
account = dict(fullName='Khách kiểm thử ' + suffix, email=f'qa.{suffix}@example.test', password='TechCare!2026', phone='0901234567', address='Dữ liệu kiểm thử')
error = check('Unauthenticated request rejected', 'GET', '/devices/my', 401)
assert error['error'] == 'UNAUTHENTICATED'
error = check('Invalid login rejected', 'POST', '/auth/login', 401, {'email':'tech@techcare.vn','password':'incorrect'})
assert error['error'] == 'INVALID_CREDENTIALS'
error = check('Cannot self-assign technician role', 'POST', '/auth/register', 400, {**account, 'role':'TECHNICIAN'})
assert error['error'] == 'UNKNOWN_FIELD' and 'role' in error['fieldErrors']
check('Name length after trimming', 'POST', '/auth/register', 400, {**account, 'fullName':' A '})
check('Phone needs digits', 'POST', '/auth/register', 400, {**account, 'phone':'---------'})
account['phone'] = '+84 901-234-567'
a = check('Customer registration', 'POST', '/auth/register', 201, account)
assert a['user']['phone'] == '+84901234567'
assert a['user']['role'] == 'CUSTOMER'
assert 'passwordHash' not in str(a)
customer = a['accessToken']
error = check('Email uniqueness case insensitive', 'POST', '/auth/register', 409, {**account, 'email':' ' + account['email'].upper() + ' '})
assert error['error'] == 'EMAIL_EXISTS' and 'email' in error['fieldErrors']
other = check('Second customer registration', 'POST', '/auth/register', 201, {**account, 'email':f'other.{suffix}@example.test'})['accessToken']
tech = check('Technician login', 'POST', '/auth/login', 200, {'email':' Tech@TechCare.vn ','password':'123456'})['accessToken']
error = check('Customer cannot view statistics', 'GET', '/statistics/overview', 403, token=customer)
assert error['error'] == 'FORBIDDEN'
check('Customer cannot search all devices', 'GET', '/devices', 403, token=customer)
check('Customer cannot manage catalogs', 'POST', '/brands', 403, {'name':'QA '+suffix}, customer)
brand = check('Create manufacturer', 'POST', '/brands', 201, {'name':'QA '+suffix,'description':'Hãng kiểm thử'}, tech)
check('Warranty months must be integer', 'POST', '/categories', 400,
      {'name':'QA '+suffix,'defaultWarrantyMonths':1.9}, tech)
category = check('Create device category', 'POST', '/categories', 201, {'name':'QA '+suffix,'description':'Loại kiểm thử','defaultWarrantyMonths':12,'warrantyPolicyNote':'Bảo hành tham khảo'}, tech)
check('Update manufacturer', 'PUT', f'/brands/{brand["id"]}', 200, {'name':'QA '+suffix,'description':'Đã cập nhật'}, tech)
check('Update device category', 'PUT', f'/categories/{category["id"]}', 200, {'name':'QA '+suffix,'defaultWarrantyMonths':24,'description':'Đã cập nhật','warrantyPolicyNote':'24 tháng tham khảo'}, tech)
today = dt.datetime.now(dt.timezone(dt.timedelta(hours=7))).date()
device = dict(brandId=brand['id'],categoryId=category['id'],deviceName='Laptop kiểm thử',model='QA-2026',serialNumber=' qa-'+suffix+' ',purchaseDate=str(today-dt.timedelta(days=10)),warrantyEndDate=str(today+dt.timedelta(days=365)))
check('Future purchase date rejected', 'POST', '/devices', 400, {**device,'purchaseDate':str(today+dt.timedelta(days=1))}, customer)
check('Warranty before purchase rejected', 'POST', '/devices', 400, {**device,'warrantyEndDate':str(today-dt.timedelta(days=20))}, customer)
check('Fractional manufacturer ID rejected', 'POST', '/devices', 400,
      {**device,'brandId':brand['id'] + 0.9}, customer)
d = check('Register customer device', 'POST', '/devices', 201, device, customer)
assert d['serialNumber'] == 'QA-'+suffix.upper()
error = check('Serial uniqueness globally enforced', 'POST', '/devices', 409, {**device,'serialNumber':d['serialNumber']}, other)
assert error['error'] == 'SERIAL_EXISTS' and 'serialNumber' in error['fieldErrors']
check('Other customer cannot edit device', 'PUT', f'/devices/{d["id"]}', 403, device, other)
check('Update own device before repair', 'PUT', f'/devices/{d["id"]}', 200, {**device,'model':'QA-UPDATED'}, customer)
error = check('Device with references cannot be deleted from catalog', 'DELETE', f'/brands/{brand["id"]}', 409, token=tech)
assert error['error'] == 'RESOURCE_IN_USE'
check('Category in use', 'DELETE', f'/categories/{category["id"]}', 409, token=tech)
for path in ['/repair-requests?categoryId=-1', '/devices?customerId=0', '/devices?categoryId=-1',
             '/repair-requests?customerName='+'x'*101, '/repair-requests?code='+'x'*101,
             '/devices?serialNumber='+'x'*101]:
    error = check('Invalid search: ' + path.split('=')[0], 'GET', path, 400, token=tech)
    field = path.split('?')[1].split('=')[0]
    assert error['error'] == 'VALIDATION_ERROR' and error['fieldErrors'].get(field)
for field, value in [('categoryId', 'abc'), ('status', 'OTHER'), ('page', '-1'), ('size', '101')]:
    error = check('Invalid parameter ' + field, 'GET', f'/repair-requests?{field}={value}', 400, token=tech)
    assert error['error'] == 'VALIDATION_ERROR' and error['fieldErrors'].get(field)
for filter_name in ('code', 'customerName'):
    for character in ('%25', '_'):
        page = check(f'Literal {filter_name} {character}', 'GET',
                     f'/repair-requests?{filter_name}={character}', 200, token=tech)
        assert page['totalElements'] == 0
for character in ('%25', '_'):
    assert not check('Literal serial ' + character, 'GET', '/devices?serialNumber=' + character, 200, token=tech)
status, error = call('POST', '/brands', 'text', tech, 'text/plain')
assert status == 415 and error['message']
results.append('Unsupported media type')
check('Wrong method', 'PATCH', '/brands', 405, token=tech)
check('Missing resource', 'GET', '/missing-resource', 404, token=tech)
issue = dict(deviceId=d['id'],issueDescription='Màn hình không hiển thị khi khởi động máy.',severity='HIGH')
check('Other customer cannot request repair', 'POST', '/repair-requests', 403, issue, other)
check('Numeric severity rejected', 'POST', '/repair-requests', 400, {**issue,'severity':3}, customer)
check('Padded short description rejected', 'POST', '/repair-requests', 400,
      {**issue,'issueDescription':'x         '}, customer)
check('Short description rejected', 'POST', '/repair-requests', 400, {**issue,'issueDescription':'Lỗi'}, customer)
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
    race = list(executor.map(lambda _: call('POST','/repair-requests',issue,customer), range(2)))
assert sorted(s for s, _ in race) == [201,409], race
results.append('Concurrent requests: exactly one open repair per device')
request = next(p for s,p in race if s == 201)
rid = request['id']
created = dt.datetime.fromisoformat(request['createdAt'])
assert created.utcoffset() is not None
vietnam = dt.timezone(dt.timedelta(hours=7))
assert request['requestCode'].split('-')[1] == created.astimezone(vietnam).strftime('%Y%m')
check('Device history prevents deletion', 'DELETE', f'/devices/{d["id"]}', 409, token=customer)
mine = check('Device reports open request', 'GET', '/devices/my', 200, token=customer)
owned = next(row for row in mine if row['id'] == d['id'])
assert owned['hasRequests'] and owned['openRequestCode'] == request['requestCode']
assert request['status'] == 'PENDING' and request['requestCode'].startswith('REQ-')
check('Device history protected from edits', 'PUT', f'/devices/{d["id"]}', 409, device, customer)
check('Other customer cannot read request', 'GET', f'/repair-requests/{rid}', 403, token=other)
check('Cannot skip repair states', 'PATCH', f'/repair-requests/{rid}/status', 400, {'status':'DELIVERED','note':'Thử bỏ qua quy trình'}, tech)
quote = dict(inspectionResult='Kiểm tra màn hình và cáp tín hiệu hiển thị.',rootCause='Cáp tín hiệu hỏng',warrantyStatus='OUT_OF_WARRANTY',estimatedCost=123456,note='Báo giá kiểm thử')
check('Customer cannot submit quote', 'PUT', f'/repair-requests/{rid}/quote', 403, quote, customer)
check('Negative quote rejected', 'PUT', f'/repair-requests/{rid}/quote', 400, {**quote,'estimatedCost':-1}, tech)
before = check('Baseline statistics', 'GET', '/statistics/overview', 200, token=tech)
for field in ('inspectionResult', 'rootCause'):
    check('Minimum length after trim: ' + field, 'PUT', f'/repair-requests/{rid}/quote', 400,
          {**quote, field:'x         '}, tech)
quote.pop('note')
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
    issued = list(executor.map(lambda _: call('PUT', f'/repair-requests/{rid}/quote', quote, tech), range(2)))
assert sorted(status for status,_ in issued) == [200,409]
q = next(body for status,body in issued if status == 200)
quote_logs = [row for row in q['statusLogs'] if row['status'] == 'QUOTED']
assert len(quote_logs) == 1 and 'Không thuộc phạm vi bảo hành' in quote_logs[0]['note']
results.append('Concurrent quote: one published quote and one conflict')
assert q['status'] == 'QUOTED'
check('Published quote immutable', 'PUT', f'/repair-requests/{rid}/quote', 409, quote, tech)
check('Other customer cannot accept quote', 'PATCH', f'/repair-requests/{rid}/quote-response', 403, {'action':'ACCEPT'}, other)
check('Invalid decision rejected', 'PATCH', f'/repair-requests/{rid}/quote-response', 400, {'action':'YES'}, customer)
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
    race = list(executor.map(lambda _: call('PATCH',f'/repair-requests/{rid}/quote-response',{'action':'ACCEPT'},customer),range(2)))
assert sorted(s for s,_ in race) == [200,400], race
results.append('Concurrent quote response applied once')
check('Repair completion requires note', 'PATCH', f'/repair-requests/{rid}/status', 400, {'status':'COMPLETED','note':''}, tech)
check('Complete repair', 'PATCH', f'/repair-requests/{rid}/status', 200, {'status':'COMPLETED','note':'Đã thay cáp và kiểm thử ổn định'}, tech)
finished = check('Hand over device', 'PATCH', f'/repair-requests/{rid}/status', 200, {'status':'DELIVERED','note':'Khách đã nhận đủ thiết bị'}, tech)
assert finished['completedAt']
mine = check('Delivered device remains locked but accepts new requests', 'GET', '/devices/my', 200, token=customer)
owned = next(row for row in mine if row['id'] == d['id'])
assert owned['hasRequests'] and owned['openRequestCode'] is None
logs = finished.get('statusLogs', finished.get('logs', []))
assert [x['status'] for x in logs] == ['PENDING','QUOTED','IN_PROGRESS','COMPLETED','DELIVERED'], finished
after = check('Statistics count accepted cost and completed requests', 'GET', '/statistics/overview', 200, token=tech)
assert after['completedRequests'] == before['completedRequests']+1
assert after['totalAcceptedCost'] == before['totalAcceptedCost']+123456
assert after['avgProcessingHours'] is not None
again = check('New request after handover allowed', 'POST', '/repair-requests', 201, issue, customer)
check('Quote second request', 'PUT', f'/repair-requests/{again["id"]}/quote', 200, quote, tech)
rejected = check('Customer rejects quote', 'PATCH', f'/repair-requests/{again["id"]}/quote-response', 200, {'action':'REJECT','note':'Không sửa chữa'}, customer)
assert rejected['status'] == 'CANCELLED'
after_reject = check('Rejected cost excluded from statistics', 'GET', '/statistics/overview', 200, token=tech)
assert after_reject['totalAcceptedCost'] == after['totalAcceptedCost']
mine = check('Customer history is scoped', 'GET', '/repair-requests/my', 200, token=customer)
assert {r['id'] for r in mine} == {rid,again['id']}
found = check('Combined request search', 'GET', f'/repair-requests?code={request["requestCode"]}&categoryId={category["id"]}&status=DELIVERED', 200, token=tech)
assert found['totalElements'] == 1
check('Invalid pagination rejected', 'GET', '/repair-requests?page=-1', 400, token=tech)
check('Invalid year rejected', 'GET', '/statistics/monthly?year=0', 400, token=tech)
monthly = check('Monthly statistics has all 12 months', 'GET', f'/statistics/monthly?year={today.year}', 200, token=tech)
assert len(monthly) == 12
check('Update contact profile', 'PUT', '/users/me', 200, {'fullName':'Khách kiểm thử cập nhật','phone':'0911111111','address':'Địa chỉ cập nhật'}, customer)
check('Logout', 'POST', '/auth/logout', 200, token=customer)
check('Revoked token rejected', 'GET', '/users/me', 401, token=customer)
fresh = check('Login again creates usable token', 'POST', '/auth/login', 200, {'email':account['email'],'password':account['password']})
assert fresh['accessToken'] != customer
check('New session works', 'GET', '/users/me', 200, token=fresh['accessToken'])
report = pathlib.Path(__file__).resolve().parents[1] / 'docs' / 'api-verification.json'
report.write_text(json.dumps({'executedAt':dt.datetime.now().isoformat(),'baseUrl':args.base,'passed':len(results),'checks':results},ensure_ascii=False,indent=2),encoding='utf-8')
print(f'ALL {len(results)} CHECKS PASSED. Report: {report}')
