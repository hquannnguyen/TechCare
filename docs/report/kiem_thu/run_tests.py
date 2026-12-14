"""Chạy các ca kiểm thử chức năng chính của TechCare trên API thật và ghi minh chứng.

Cách chạy (backend đang chạy, dữ liệu mẫu đã seed):
    python docs/report/kiem_thu/run_tests.py http://localhost:8081

Kết quả ghi vào ket_qua_kiem_thu.json và ket_qua_kiem_thu.md cùng thư mục.
Mỗi lần chạy tạo thêm thiết bị và phiếu thử nghiệm có serial bắt đầu bằng "W06-".
"""
import json
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8081").rstrip("/")
OUT = Path(__file__).resolve().parent
PW = "123456"
TECH, K1, K2 = "tech@techcare.vn", "khach1@gmail.com", "khach2@gmail.com"
TS = datetime.now().strftime("%m%d%H%M%S")
results = []


def call(method, path, token=None, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(BASE + path, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            raw = r.read().decode() or "null"
            return r.status, json.loads(raw)
    except urllib.error.HTTPError as e:
        raw = e.read().decode() or "null"
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, raw


def msg(body):
    if isinstance(body, dict):
        m = body.get("message") or ""
        fe = body.get("fieldErrors")
        if fe:
            m += " " + "; ".join(f"{k}: {v}" for k, v in fe.items())
        return m.strip()
    return ""


def record(tc, group, scenario, expected, status, ok, actual):
    results.append({"tc": tc, "group": group, "scenario": scenario, "expected": expected,
                    "status": status, "actual": actual, "pass": bool(ok)})
    print(f"{tc} {'ĐẠT ' if ok else 'KHÔNG ĐẠT'} {status} {actual}")


def expect(tc, group, scenario, expected, code, resp, extra_ok=True, extra=""):
    status, body = resp
    actual = f"{status}" + (f", {extra}" if extra else "") + (f" — “{msg(body)}”" if msg(body) else "")
    record(tc, group, scenario, expected, status, status == code and extra_ok, actual)
    return body


def login(email, pw=PW):
    s, b = call("POST", "/api/auth/login", body={"email": email, "password": pw})
    assert s == 200, f"không đăng nhập được {email}: {s} {b}"
    return b["accessToken"], b["user"]


def device(token, serial, purchase="2026-06-01", end="2027-06-01", name="Thiết bị kiểm thử W06"):
    return call("POST", "/api/devices", token, {
        "brandId": BRAND["id"], "categoryId": CAT["id"], "deviceName": name, "model": "W06",
        "serialNumber": serial, "purchaseDate": purchase, "warrantyEndDate": end})


def quote(token, rid, warranty="OUT_OF_WARRANTY", cost=450000):
    return call("PUT", f"/api/repair-requests/{rid}/quote", token, {
        "inspectionResult": "Kiểm tra nguồn và bo mạch", "rootCause": "Hỏng IC nguồn",
        "warrantyStatus": warranty, "estimatedCost": cost, "note": "Báo giá kiểm thử W06"})


def new_request(token, device_id):
    return call("POST", "/api/repair-requests", token, {
        "deviceId": device_id, "issueDescription": "Máy không lên nguồn (kiểm thử W06)", "severity": "HIGH"})


tech, _ = login(TECH)
k1, k1_user = login(K1)
k2, _ = login(K2)
BRAND = call("GET", "/api/brands", tech)[1][0]
CAT = call("GET", "/api/categories", tech)[1][0]

# --- Xác thực
email = f"w06_{TS}@test.vn"
expect("TC-01", "Đăng ký", "Gửi kèm trường role = TECHNICIAN", "400, không tạo tài khoản quyền cao", 400,
       call("POST", "/api/auth/register", body={"fullName": "Thử Quyền", "email": email, "password": "12345678",
                                                "phone": "0912345678", "role": "TECHNICIAN"}),
       call("POST", "/api/auth/login", body={"email": email, "password": "12345678"})[0] == 401,
       "tài khoản không được tạo")
expect("TC-02", "Đăng ký", "Email đã tồn tại (khác hoa/thường)", "409, thông báo email đã dùng", 409,
       call("POST", "/api/auth/register", body={"fullName": "Trùng Email", "email": K1.upper(), "password": "12345678",
                                                "phone": "0912345678"}))
expect("TC-03", "Đăng nhập", "Sai mật khẩu", "401, thông báo chung", 401,
       call("POST", "/api/auth/login", body={"email": K1, "password": "sai-mat-khau"}))
tmp, _ = login(K2)
call("POST", "/api/auth/logout", tmp)
expect("TC-04", "Đăng xuất", "Dùng lại token sau khi đăng xuất", "401", 401, call("GET", "/api/users/me", tmp))

# --- Danh mục
expect("TC-05", "Danh mục", "Khách hàng gọi API thêm hãng", "403", 403,
       call("POST", "/api/brands", k1, {"name": f"Hãng thử {TS}"}))
expect("TC-06", "Danh mục", "Thêm hãng trùng tên (khác hoa/thường)", "409", 409,
       call("POST", "/api/brands", tech, {"name": BRAND["name"].swapcase()}))

# --- Thiết bị
s, devA = device(k1, f"W06-{TS}-A")
assert s == 201, (s, devA)
_, devE = device(k1, f"W06-{TS}-E", "2023-01-01", "2024-01-01", "Thiết bị hết hạn W06")
_, devR = device(k1, f"W06-{TS}-R", name="Thiết bị từ chối W06")
expect("TC-07", "Thiết bị", "Serial trùng sau chuẩn hóa", "409, không lộ chủ thiết bị", 409,
       device(k2, f"  w06-{TS}-a "))
expect("TC-08", "Thiết bị", "Ngày hết hạn trước ngày mua", "400", 400,
       device(k1, f"W06-{TS}-X", "2026-06-01", "2026-01-01"))
expect("TC-09", "Thiết bị", "Khách A sửa/xóa thiết bị khách B", "403", 403,
       call("PUT", f"/api/devices/{devA['id']}", k2, {
           "brandId": BRAND["id"], "categoryId": CAT["id"], "deviceName": "Chiếm quyền", "model": "X",
           "serialNumber": devA["serialNumber"], "purchaseDate": "2026-06-01", "warrantyEndDate": "2027-06-01"}),
       call("DELETE", f"/api/devices/{devA['id']}", k2)[0] == 403, "PUT và DELETE đều bị chặn")

# --- Gửi yêu cầu
expect("TC-10", "Gửi yêu cầu", "Tạo phiếu cho thiết bị người khác", "403", 403, new_request(k2, devA["id"]))
s, reqA = new_request(k1, devA["id"])
code_ok = s == 201 and re.fullmatch(r"REQ-\d{6}-\d{4,}", reqA.get("requestCode", "")) and reqA.get("status") == "PENDING"
record("TC-12", "Gửi yêu cầu", "Tạo phiếu hợp lệ", "201, mã REQ-YYYYMM-NNNN, PENDING", s, code_ok,
       f"{s}, mã {reqA.get('requestCode')}, {reqA.get('status')}")
expect("TC-11", "Gửi yêu cầu", "Phiếu thứ hai khi đang có phiếu mở", "409", 409, new_request(k1, devA["id"]))
rid = reqA["id"]

# --- Báo giá
expect("TC-13", "Báo giá", "Chi phí âm", "400", 400, quote(tech, rid, cost=-1))
s, reqE = new_request(k1, devE["id"])
expect("TC-14", "Báo giá", "Thiết bị hết hạn nhưng chọn IN_WARRANTY", "400", 400,
       quote(tech, reqE["id"], "IN_WARRANTY", 0))
s, q = quote(tech, rid)
assert s == 200 and q["status"] == "QUOTED", (s, q)
expect("TC-15", "Báo giá", "Báo giá lại phiếu đã QUOTED", "400", 400, quote(tech, rid))

# --- Phản hồi báo giá
expect("TC-16", "Phản hồi", "KTV hoặc khách khác phản hồi thay", "403", 403,
       call("PATCH", f"/api/repair-requests/{rid}/quote-response", tech, {"action": "ACCEPT"}),
       call("PATCH", f"/api/repair-requests/{rid}/quote-response", k2, {"action": "ACCEPT"})[0] == 403,
       "KTV và khách khác đều bị chặn")
s, acc = call("PATCH", f"/api/repair-requests/{rid}/quote-response", k1, {"action": "ACCEPT", "note": "Đồng ý sửa"})
record("TC-17", "Phản hồi", "Chủ phiếu ACCEPT", "200, IN_PROGRESS / ACCEPTED", s,
       s == 200 and acc.get("status") == "IN_PROGRESS" and acc.get("quoteStatus") == "ACCEPTED",
       f"{s}, {acc.get('status')} / {acc.get('quoteStatus')}")

# --- Tiến độ
expect("TC-18", "Tiến độ", "IN_PROGRESS → DELIVERED (bỏ bước)", "400", 400,
       call("PATCH", f"/api/repair-requests/{rid}/status", tech, {"status": "DELIVERED", "note": "Bỏ bước"}))
s1, done = call("PATCH", f"/api/repair-requests/{rid}/status", tech, {"status": "COMPLETED", "note": "Đã thay IC nguồn"})
time.sleep(1)
s2, dlv = call("PATCH", f"/api/repair-requests/{rid}/status", tech, {"status": "DELIVERED", "note": "Đã bàn giao"})
_, detail = call("GET", f"/api/repair-requests/{rid}", k1)
logs = [l.get("status") for l in detail.get("statusLogs", [])]
ms = lambda t: (t or "")[:23]  # DB lưu đến micro giây, phản hồi ngay sau khi lưu có nano giây
same = bool(done.get("completedAt")) and ms(done.get("completedAt")) == ms(dlv.get("completedAt"))
ok = s1 == 200 and s2 == 200 and same \
    and dlv.get("status") == "DELIVERED" and len(logs) == 5
record("TC-19", "Tiến độ", "COMPLETED rồi DELIVERED", "200; completedAt giữ nguyên; đủ 5 log", s2, ok,
       f"{s1} rồi {s2}, completedAt {'giữ nguyên' if same else 'bị đổi'}, "
       f"{len(logs)} log ({' → '.join(map(str, logs))})")

# --- Tra cứu
s, page = call("GET", f"/api/repair-requests?customerName={urllib.request.quote(k1_user['fullName'])}&status=DELIVERED&size=100", tech)
items = page.get("content", []) if isinstance(page, dict) else []
ok = s == 200 and any(i["id"] == rid for i in items) and all(
    i["status"] == "DELIVERED" and k1_user["fullName"].lower() in i["customerName"].lower() for i in items)
record("TC-20", "Tra cứu", "Kết hợp tên khách + trạng thái", "Chỉ trả phiếu thỏa cả hai điều kiện", s, ok,
       f"{s}, {len(items)} phiếu, tất cả đúng khách và DELIVERED" if ok else f"{s}, kết quả lẫn phiếu không thỏa")

# --- Thống kê
expect("TC-21", "Thống kê", "Khách hàng gọi API thống kê", "403", 403, call("GET", "/api/statistics/overview", k1))
s, ov = call("GET", "/api/statistics/overview", tech)
allreq, pg = [], 0
while True:
    _, p = call("GET", f"/api/repair-requests?size=100&page={pg}", tech)
    allreq += p["content"]
    pg += 1
    if pg >= p["totalPages"]:
        break
parse = lambda t: datetime.fromisoformat(t[:19])
done_rows = [r for r in allreq if r.get("completedAt")]
exp_total = len(allreq)
exp_done = sum(r["status"] in ("COMPLETED", "DELIVERED") for r in allreq)
exp_avg = sum((parse(r["completedAt"]) - parse(r["createdAt"])).total_seconds() for r in done_rows) / 3600 / len(done_rows) if done_rows else 0
exp_cost = sum(float(r["estimatedCost"] or 0) for r in allreq if r.get("quoteStatus") == "ACCEPTED")
ok = s == 200 and ov["totalRequests"] == exp_total and ov["completedRequests"] == exp_done \
    and abs((ov["avgProcessingHours"] or 0) - exp_avg) < 0.05 and abs(float(ov["totalAcceptedCost"]) - exp_cost) < 1
record("TC-22", "Thống kê", "So sánh chỉ tiêu với dữ liệu thực", "Đúng công thức bốn chỉ tiêu", s, ok,
       f"API: {ov['totalRequests']} phiếu, {ov['completedRequests']} hoàn thành, {ov['avgProcessingHours']} giờ TB, "
       f"{float(ov['totalAcceptedCost']):,.0f} đ; tự tính: {exp_total}, {exp_done}, {exp_avg:.2f}, {exp_cost:,.0f} đ")

# --- Bổ sung cho tiêu chí W06
s, reqR = new_request(k1, devR["id"])
quote(tech, reqR["id"], cost=300000)
s, rej = call("PATCH", f"/api/repair-requests/{reqR['id']}/quote-response", k1, {"action": "REJECT", "note": "Chi phí cao"})
record("TC-23", "Phản hồi", "Chủ phiếu REJECT", "200, CANCELLED / REJECTED", s,
       s == 200 and rej.get("status") == "CANCELLED" and rej.get("quoteStatus") == "REJECTED",
       f"{s}, {rej.get('status')} / {rej.get('quoteStatus')}")
expect("TC-24", "Phân quyền", "Khách B mở chi tiết phiếu của khách A", "403", 403,
       call("GET", f"/api/repair-requests/{rid}", k2))

# --- Ghi minh chứng
results.sort(key=lambda r: r["tc"])
stamp = datetime.now().strftime("%d/%m/%Y %H:%M")
(OUT / "ket_qua_kiem_thu.json").write_text(json.dumps({"base": BASE, "time": stamp, "results": results},
                                                      ensure_ascii=False, indent=2), encoding="utf-8")
n_pass = sum(r["pass"] for r in results)
lines = [f"# Kết quả kiểm thử API — TechCare", "",
         f"- Thời điểm chạy: {stamp}", f"- Máy chủ: `{BASE}`",
         f"- Kết quả: **{n_pass}/{len(results)} ca đạt**", "",
         "| Mã | Chức năng | Kịch bản | Kết quả mong đợi | Kết quả thực tế | Đánh giá |",
         "|---|---|---|---|---|---|"]
for r in results:
    lines.append(f"| {r['tc']} | {r['group']} | {r['scenario']} | {r['expected']} | {r['actual'].replace('|', '/')} | "
                 f"{'Đạt' if r['pass'] else '**Không đạt**'} |")
(OUT / "ket_qua_kiem_thu.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"\n{n_pass}/{len(results)} đạt")
