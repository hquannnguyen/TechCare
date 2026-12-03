# Báo cáo rà soát demo TechCare — Đề 16

**Ngày rà soát:** 03/12/2026
**Phạm vi:** Toàn bộ demo local (frontend `http://localhost:5173`, backend `http://localhost:8081`) đối chiếu với [requirement_spec.md](requirement_spec.md) (SRS-DE16 v1.0).
**Cách kiểm tra:**
- 72 ca kiểm thử API tự động (xác thực, phân quyền, IDOR, máy trạng thái, validate, tra cứu, thống kê, định dạng lỗi).
- Đi qua giao diện bằng tài khoản khách hàng `khach1@gmail.com` và kỹ thuật viên `tech@techcare.vn`.
- Đọc code tại các điểm nghi ngờ.

> Cập nhật sau rà soát ngày 03/12/2026. Các bước tái hiện bên dưới mô tả phiên bản trước khi sửa. Kết quả kiểm thử HTTP nằm trong [api-verification.json](api-verification.json).

---

## 1. Tóm tắt lượt rà soát ban đầu

| Mức độ | Số lượng | Ý nghĩa |
|---|---|---|
| Cao | 1 | Thầy cô dễ thấy ngay khi xem demo |
| Trung bình | 5 | Lệch đặc tả, có ca kiểm thử chứng minh được |
| Thấp | 6 | Trải nghiệm / chữ hiển thị / độ bền vững |
| Môi trường | 2 | Cấu hình chạy demo và dữ liệu thử nghiệm |

Bảng trên ghi nhận BUG-01 đến BUG-12 và hai vấn đề môi trường của lượt đầu. Mục 5 ghi các lỗi phát hiện và xác minh sau đó.

---

## 2. Danh sách lỗi

### BUG-01 — Mã phiếu seed lệch tháng so với ngày gửi · **Cao**

| | |
|---|---|
| Vị trí | `backend/src/main/java/com/warranty/system/config/DataInitializer.java` (khoảng dòng 131–215) |
| Đặc tả | BR-10: mã dạng `REQ-YYYYMM-NNNN`, YYYYMM là tháng tạo phiếu |
| Hiện tượng | Mã được ghi cứng (`REQ-202609-0001`, `REQ-202610-0001`, `REQ-202611-0001..0003`), còn `createdAt` tính tương đối theo `now()` (`now.minusMonths(2)`, `now.minusDays(2)`, `now.minusHours(3)`...). |
| Tái hiện | Seed DB vào tháng 12/2026 → `REQ-202611-0003` có ngày gửi `13:58 03/12/2026`; `REQ-202610-0001` gửi tháng 11; `REQ-202609-0001` gửi tháng 10. |
| Mong đợi | Tháng trong mã trùng tháng của `createdAt`. |
| Cách sửa | Sinh mã từ chính `createdAt` của bản ghi seed, ví dụ `"REQ-" + createdAt.format(ofPattern("yyyyMM")) + "-" + String.format("%04d", n)`. |
| Trạng thái | Đã sửa. Seed và phiếu mới cùng sinh mã từ thời điểm gửi. Migration sửa các phiếu seed cũ bị lệch tháng. |

### BUG-02 — Ký tự `%` và `_` trong ô tìm kiếm bị hiểu là ký tự đại diện · **Trung bình**

| | |
|---|---|
| Vị trí | `service/RepairRequestService.java:98`, `:103–105`; `service/CustomerDeviceService.java:50` |
| Đặc tả | BR-13: "Không diễn giải ký tự % hoặc _ do người dùng nhập thành wildcard"; mục 9.1: "escape wildcard tìm kiếm" |
| Tái hiện | `GET /api/repair-requests?code=%25` → trả **7/7** phiếu. `?customerName=_` → trả 7/7. |
| Mong đợi | 0 kết quả (không có mã/tên nào chứa ký tự `%` hay `_`). |
| Cách sửa | Escape trước khi ghép: `s.replace("\\","\\\\").replace("%","\\%").replace("_","\\_")` và dùng `cb.like(expr, pattern, '\\')`. Áp dụng cho cả tìm serial thiết bị. |
| Trạng thái | Đã sửa. Mã phiếu, tên khách, số điện thoại và serial dùng tìm kiếm chuỗi con theo nghĩa đen. |

### BUG-03 — Xóa hãng / loại / thiết bị đang được dùng trả 400 thay vì 409 · **Trung bình**

| | |
|---|---|
| Vị trí | `service/BrandService.java:66`, `service/DeviceCategoryService.java:70`, `service/CustomerDeviceService.java:139` |
| Đặc tả | FR-05, FR-06, FR-08, API-09/13/17: `409 RESOURCE_IN_USE` / `409 DEVICE_HAS_HISTORY` |
| Tái hiện | `DELETE /api/brands/1` (Apple đang có thiết bị) → **400** "Không thể xóa hãng 'Apple'…". |
| Mong đợi | **409 Conflict**. |
| Cách sửa | Đổi `throw new BusinessException(...)` thành `throw new DuplicateResourceException(...)` (hoặc thêm `ConflictException` map sang 409) ở cả 3 chỗ. Lưu ý `PUT /devices/{id}` cho thiết bị đã có phiếu đã trả 409 đúng, chỉ `DELETE` bị lệch. |
| Trạng thái | Đã sửa. API xóa cả ba loại tài nguyên đang được dùng trả 409. |

### BUG-04 — Gửi sai Content-Type gây lỗi 500 · **Trung bình**

| | |
|---|---|
| Vị trí | `exception/GlobalExceptionHandler.java` — thiếu handler cho `HttpMediaTypeNotSupportedException`, rơi vào `handleGeneric` (500) |
| Đặc tả | Mục 9.1: "Content-Type khác JSON với request có body trả 415" |
| Tái hiện | `POST /api/brands` với `Content-Type: text/plain`, body `x` → **500** "Không thể xử lý yêu cầu…" và log ERROR stack trace. |
| Mong đợi | **415 Unsupported Media Type**. |
| Cách sửa | Thêm `@ExceptionHandler(HttpMediaTypeNotSupportedException.class)` trả `HttpStatus.UNSUPPORTED_MEDIA_TYPE`. Nên thêm luôn `HttpRequestMethodNotSupportedException` → 405 và `NoResourceFoundException` → 404 để không ra 500. |
| Trạng thái | Đã sửa. Xác minh phản hồi 415, 405 và 404 có thông báo. |

### BUG-05 — Email có khoảng trắng đầu/cuối bị báo "định dạng không hợp lệ" · **Trung bình**

| | |
|---|---|
| Vị trí | `dto/request/RegisterRequest.java:16`, `dto/request/LoginRequest.java:13` |
| Đặc tả | Mục 6.2: email "trim và lowercase" |
| Tái hiện | `POST /api/auth/login` với `" Khach1@Gmail.com "` → **400** "Định dạng email không hợp lệ". Đăng ký với `"KHACH1@gmail.com "` → 400 thay vì 409. |
| Mong đợi | Trim trước khi validate → đăng nhập thành công / đăng ký trả 409 trùng email. (Riêng chữ hoa không khoảng trắng đã xử lý đúng.) |
| Cách sửa | Trim trong setter của DTO (`this.email = email == null ? null : email.trim().toLowerCase();`) hoặc đăng ký `StringTrimmerEditor` qua `@InitBinder`/Jackson deserializer, để `@Email` chạy trên giá trị đã trim. Frontend cũng nên `.trim()` trước khi gửi. |
| Trạng thái | Đã sửa. Đăng nhập và đăng ký chuẩn hóa email trước khi validate. |

### BUG-06 — Thời gian không gắn múi giờ, phụ thuộc giờ máy chủ · **Trung bình**

| | |
|---|---|
| Vị trí | Toàn backend dùng `LocalDateTime.now()` (vd. `RepairRequestService.generateRequestCode`, `GlobalExceptionHandler.build`); truy vấn thống kê `repository/RepairRequestRepository.java:43–49` dùng `EXTRACT(MONTH/YEAR FROM created_at)` không đổi múi giờ; không có cấu hình `Asia/Ho_Chi_Minh` ở đâu. |
| Đặc tả | ASM-12: nghiệp vụ dùng UTC+7, lưu UTC, trả ISO 8601 **có múi giờ**; KPI-01: tháng tính theo UTC+7 |
| Tái hiện | API trả `"createdAt": "2026-12-03T17:13:35.87062"` — không có `+07:00`. Hiện chạy đúng chỉ vì máy Windows đang để giờ Việt Nam; nếu chạy trên máy/Docker UTC thì mã phiếu, biểu đồ tháng và "Gửi lúc" lệch 7 giờ (biên tháng có thể lệch tháng). |
| Cách sửa (tối thiểu) | Đặt cố định múi giờ: `spring.jackson.time-zone: Asia/Ho_Chi_Minh`, `spring.jpa.properties.hibernate.jdbc.time_zone: Asia/Ho_Chi_Minh`, và `TimeZone.setDefault(TimeZone.getTimeZone("Asia/Ho_Chi_Minh"))` trong `main`. Cách đầy đủ: chuyển sang `OffsetDateTime`/`TIMESTAMPTZ`. |
| Trạng thái | Đã sửa. Đã kiểm tra JVM UTC, chuyển timestamp cũ sang timestamptz và thống kê tại biên tháng theo giờ Việt Nam. |

### BUG-07 — Mã phiếu mới có 5 chữ số, không đồng bộ với mã seed · **Thấp**

| | |
|---|---|
| Vị trí | `backend/src/main/resources/data.sql:2` (`START WITH 10000`), `database/schema.sql:107` |
| Đặc tả | BR-10 cho phép ≥ 4 chữ số → **không sai đặc tả**, nhưng hiển thị thiếu nhất quán. |
| Tái hiện | Phiếu tạo mới: `REQ-202612-10001`, `REQ-202612-10002`; phiếu seed: `REQ-202611-0003`. |
| Cách sửa | Cho sequence bắt đầu từ 1 (setval theo MAX hiện có) để ra `REQ-202612-0004`. Lưu ý giữ logic `GREATEST(...)` để không tái sử dụng số cũ. |
| Trạng thái | Đã sửa. DB mới cấp số từ 1, đệm tối thiểu 4 chữ số. DB hiện hữu tiếp tục sequence đang dùng. |

### BUG-08 — Nhãn mức độ khác đặc tả · **Thấp**

| | |
|---|---|
| Vị trí | `frontend/src/utils/format.js:66–69` và các option trong form tạo phiếu |
| Đặc tả | Mục 4.4: LOW/MEDIUM/HIGH/CRITICAL = **Nhẹ / Trung bình / Nặng / Nghiêm trọng** |
| Hiện tại | Thấp / Trung bình / Cao / Khẩn cấp |
| Cách sửa | Đổi `label` trong `SEVERITY_META` (và text option trong modal tạo phiếu nếu viết riêng). |
| Trạng thái | Đã sửa. Form và nhãn hiển thị dùng Nhẹ, Trung bình, Nặng, Nghiêm trọng. |

### BUG-09 — Form tạo phiếu vẫn cho chọn thiết bị đang có phiếu mở · **Thấp**

| | |
|---|---|
| Vị trí | `frontend/src/pages/customer/CustomerRequestsPage.jsx` (modal "Gửi yêu cầu sửa chữa mới"), `CustomerDevicesPage.jsx` (nút "Gửi sửa chữa") |
| Tái hiện | Thiết bị Dell XPS đang có `REQ-202611-0003` (Chờ tiếp nhận) → vẫn bấm "Gửi sửa chữa" được, điền form, gửi xong mới báo "Thiết bị đang có yêu cầu chưa kết thúc". |
| Mong đợi | Server chặn đúng (409) — chỉ là UX: nên disable option / nút và ghi chú "Đang có phiếu REQ-… chưa kết thúc". |
| Trạng thái | Đã sửa. Danh sách thiết bị và form đều khóa thiết bị có phiếu mở, hiển thị mã phiếu. |

### BUG-10 — Thiết bị đã có lịch sử vẫn hiện nút sửa / xóa · **Thấp**

| | |
|---|---|
| Vị trí | `frontend/src/pages/customer/CustomerDevicesPage.jsx` |
| Đặc tả | ASM-11, FR-08: thiết bị đã có phiếu thì khóa sửa/xóa |
| Tái hiện | Dell XPS, iPhone 15 (đã có phiếu) vẫn có icon bút chì và thùng rác; bấm sẽ nhận lỗi 409 từ server. |
| Cách sửa | Backend trả thêm cờ `hasRequests` (hoặc `editable`) trong `CustomerDeviceResponse`; frontend ẩn/disable nút kèm tooltip. |
| Trạng thái | Đã sửa. Thiết bị đã có lịch sử khóa sửa và xóa kể cả sau khi bàn giao. |

### BUG-11 — Phiếu "Chờ tiếp nhận" lại ghi "Tiếp nhận lúc" · **Thấp**

| | |
|---|---|
| Vị trí | `frontend/src/pages/tech/TechRequestDetailPage.jsx:154` |
| Hiện tượng | Hiển thị `createdAt` (thời điểm khách gửi) với nhãn "Tiếp nhận lúc", trong khi phiếu chưa được tiếp nhận. |
| Cách sửa | Đổi thành "Gửi lúc" cho đồng bộ với trang khách hàng. |
| Trạng thái | Đã sửa. Trang chi tiết kỹ thuật viên ghi Gửi lúc. |

### BUG-12 — Form báo giá vẫn cho chọn "Áp dụng bảo hành" khi thiết bị đã hết hạn · **Thấp**

| | |
|---|---|
| Vị trí | `frontend/src/pages/tech/TechRequestDetailPage.jsx` (khối "Kiểm tra & báo giá") |
| Đặc tả | BR-11: không xác nhận IN_WARRANTY khi đã hết hạn theo hồ sơ |
| Tái hiện | Phiếu `REQ-202611-0003` (Dell, hết hạn 03/10/2026) vẫn có lựa chọn "Áp dụng bảo hành". Server chặn đúng (400 "Thiết bị đã hết thời hạn bảo hành…"). |
| Cách sửa | Disable lựa chọn IN_WARRANTY khi `device.warrantyEndDate < today`, kèm dòng giải thích. |
| Trạng thái | Đã sửa. Phiếu của thiết bị hết hạn khóa lựa chọn áp dụng bảo hành và hiển thị lý do. |

---

## 3. Vấn đề môi trường demo

Đã kiểm tra cấu hình backend trên cổng 8081 và frontend qua Vite proxy. [README](../README.md) có hướng dẫn dùng DB demo riêng. Trên DB demo mới, thống kê trả 5 phiếu, 2 phiếu hoàn thành, trung bình 20 giờ và chi phí đã chấp nhận 3.420.000 ₫.

### ENV-01 — Backend chạy cổng 8081, tài liệu ghi 8080

- Cổng 8080 trên máy đang bị tiến trình `AgentService.exe` chiếm (nhận kết nối nhưng không trả lời → request treo).
- Backend thật chạy với `--server.port=8081`; Vite được trỏ proxy qua biến `API_PROXY_TARGET`.
- `AGENTS.md`, `README.md`, Postman collection và Swagger URL vẫn ghi `8080`.
- **Đề xuất:** ghi chú cách chạy cổng 8081 trong README (`mvn spring-boot:run -Dspring-boot.run.arguments=--server.port=8081` và `$env:API_PROXY_TARGET="http://localhost:8081"; npm run dev`), hoặc giải phóng cổng 8080 trước buổi demo.

### ENV-02 — Dữ liệu thử nghiệm còn trong DB

Trong quá trình rà soát đã tạo thêm (cho `khach1@gmail.com`):

| Loại | Dữ liệu |
|---|---|
| Thiết bị | "May ra soat" serial `SN-RS-292814` (còn hạn), `SN-RSX-292814` (hết hạn) |
| Phiếu | `REQ-202612-10001` (Đã bàn giao, 450.000 ₫), `REQ-202612-10002` (Đã từ chối, 777.000 ₫) |
| Tài khoản | Có thể có 1 tài khoản dạng `rs…@test.vn` |

Ảnh hưởng: dashboard hiện 7 phiếu / 3 hoàn thành / TB 13,33 giờ / 3.870.000 ₫ thay vì số liệu seed gốc (5 / 2 / 20 giờ / 3.420.000 ₫). Dữ liệu seed gốc không bị thay đổi.
**Đã xử lý môi trường demo.** Bản demo dùng cơ sở dữ liệu seed riêng. Script kiểm thử ghi dữ liệu vào cơ sở dữ liệu QA riêng.

---

## 4. Các hạng mục đã kiểm tra và **đạt**

| Nhóm | Ca kiểm thử | Kết quả |
|---|---|---|
| Đăng ký | Body có `role` → 400; email trùng (chữ hoa) → 409; mật khẩu 7 ký tự → 400; SĐT `abc123` → 400 | Đạt |
| Đăng nhập / đăng xuất | Sai mật khẩu → 401; không token → 401; token sau logout → 401 | Đạt |
| Hồ sơ | `/users/me` không có `passwordHash`; PUT kèm `role` → 400 | Đạt |
| Danh mục | Khách tạo hãng → 403; trùng tên (hoa/thường, khoảng trắng) → 409; tháng bảo hành 121 → 400; sửa id không tồn tại → 404 | Đạt |
| Thiết bị | IDOR sửa/xóa thiết bị người khác → 403; khách gọi `GET /devices` → 403; serial trùng (thường + khoảng trắng) → 409, không lộ chủ; hạn BH < ngày mua → 400; ngày mua tương lai → 400; `2026-02-30` → 400; serial chuẩn hóa chữ hoa; sửa thiết bị đã có phiếu → 409 | Đạt |
| Tạo phiếu | Thiết bị người khác → 403; mô tả < 10 ký tự → 400; severity `URGENT` → 400; gửi kèm `status`/`estimatedCost` → 400; khởi tạo PENDING/NOT_QUOTED; phiếu mở thứ hai → 409 | Đạt |
| Xem phiếu | Khách khác xem → 403; id không tồn tại → 404 | Đạt |
| Máy trạng thái | Đồng ý khi chưa báo giá → 400; PENDING→COMPLETED → 400; chi phí âm → 400; khách báo giá → 403; báo giá lại khi phiếu đang QUOTED → 409; KTV trả lời thay khách → 403; khách khác trả lời → 403; action `CANCEL` → 400; đổi quyết định → 400; IN_PROGRESS→DELIVERED → 400; ghi chú trống → 400; DELIVERED→COMPLETED → 400; `completedAt` giữ nguyên khi bàn giao | Đạt |
| Nhật ký | Đủ 5 log PENDING→QUOTED→IN_PROGRESS→COMPLETED→DELIVERED; log đồng ý ghi đúng người là khách (`updatedByRole: CUSTOMER`) | Đạt |
| BR-11 | Thiết bị hết hạn chọn IN_WARRANTY → 400; từ chối → CANCELLED/REJECTED | Đạt |
| Tra cứu | Mã không phân biệt hoa/thường; tên khách + trạng thái kết hợp AND; status sai → 400; `size=101` → 400; trang vượt phạm vi → 200 rỗng, giữ `totalElements`; khách gọi API tra cứu KTV → 403 | Đạt |
| Thống kê | Overview đúng công thức (completed = COMPLETED+DELIVERED, chi phí chỉ ACCEPTED, TB giờ theo `completed_at`); khách → 403; `year=abc`/`1999` → 400; biểu đồ đủ 12 tháng | Đạt |
| Lỗi chung | JSON hỏng → 400; định dạng `ApiErrorResponse` thống nhất | Đạt |
| Giao diện | Khách vào `/tech/*` → trang 403; hộp xác nhận báo giá hiện mã phiếu + số tiền; báo lỗi 409 rõ ràng trong form; lọc phiếu theo trạng thái + mã hoạt động; không có lỗi JavaScript trên console | Đạt |

---

## 5. Các lỗi bổ sung đã sửa và kiểm chứng ngày 03/12/2026

### Chi tiết phiếu, báo giá và các thao tác liên quan

| Mã | Cách tái hiện trước khi sửa | Cách sửa | Kết quả kiểm tra sau sửa |
|---|---|---|---|
| BUG-13 · P1 | Mở hai phiếu rồi quay lại khi phản hồi của phiếu thứ hai về chậm. URL và nội dung có thể trỏ tới hai phiếu khác nhau. | Mỗi đường dẫn có trạng thái trang và hộp xác nhận riêng. Thao tác gửi ID của phiếu đang hiển thị. | Ở cả hai vai trò, phiếu 0005 vẫn hiển thị sau khi phản hồi của 0004 hoặc 0003 về trễ. Rời phiếu khi hộp duyệt giá đang mở sẽ đóng hộp. |
| BUG-14 · P1 | Nhập 350.000 ₫ rồi chọn áp dụng bảo hành. Form ghi đè chi phí thành 0 ₫. | Tách lựa chọn bảo hành khỏi ô tiền. Khi lập báo giá mới, kỹ thuật viên chủ động nhập chi phí. | Khách xem và chấp nhận đúng 350.000 ₫. Số 0 do kỹ thuật viên nhập cũng được giữ khi đổi lựa chọn. |
| BUG-15 | Tìm theo serial rồi xóa bộ lọc khi truy vấn đang chạy. Kết quả cũ ghi đè bảng đã đặt lại. | Chỉ áp dụng phản hồi cho lần tìm kiếm hiện hành. | Bảng giữ đủ 4 thiết bị dù truy vấn cũ trả 200 hay 503. Tìm lại theo serial trả đúng 1 thiết bị. |
| BUG-16 | Đăng xuất ở tab thứ nhất trong khi tab thứ hai đang hiển thị hồ sơ. | Đồng bộ thay đổi phiên giữa các tab và tải lại danh tính khi đổi tài khoản. | Cả hai tab về trang đăng nhập. Quay lại vẫn cần đăng nhập. Khi API đăng xuất trả 503, người dùng giữ phiên để thử lại. |
| BUG-17 | Gửi ảnh PNG hợp lệ khi máy chủ không ghi được tệp. Lỗi lưu trữ từng được trả như lỗi nhập liệu. | Phân biệt lỗi I/O với lỗi xác thực tệp và hoàn tác giao dịch tạo phiếu khi ghi thất bại. | API trả 500, lịch sử còn 0 phiếu. Khôi phục chỗ lưu rồi gửi lại tạo đúng 1 phiếu, 1 mốc lịch sử và 1 ảnh trùng nội dung gốc. Tệp rỗng trả 400. |
| BUG-18 | Sửa tên, điện thoại hoặc địa chỉ rồi muốn bỏ bản nháp ngay trong form hồ sơ. | Thêm nút khôi phục các giá trị đã lưu gần nhất và xóa lỗi của bản nháp. | Đạt sau lỗi nhập liệu, sau một lần lưu thành công và sau lỗi máy chủ 503. Bấm khôi phục không gửi yêu cầu cập nhật. |

### Các phát hiện khác trong cùng đợt

| Chức năng | Phần đã sửa và cách xác minh |
|---|---|
| Tra cứu phiếu | Lọc nhanh theo trạng thái, tìm kiếm và phân trang giữ kết quả của truy vấn đang áp dụng. Đã thử cho phản hồi cũ về sau phản hồi mới. |
| Thống kê | Chọn năm trong khoảng 2000–2100. Khi đổi năm liên tục, bảng và biểu đồ hiển thị đúng năm được chọn. Đã kiểm tra 12 tháng của năm 2020. |
| Tải hồ sơ và thiết bị | Hồ sơ trả 503 cho phép thử lại, 401 yêu cầu đăng nhập. Form gửi phiếu có trạng thái tải thiết bị và nút thử lại, kể cả khi mở từ liên kết của thiết bị. |
| Ngày mua và danh mục | Ngày mua dùng múi giờ Việt Nam. Đã kiểm tra thời điểm qua nửa đêm bằng trình duyệt ở múi giờ Los Angeles. Số tháng bảo hành phải là số nguyên từ 0 đến 120. |
| Dữ liệu đầu vào và lỗi API | Chuẩn hóa tên, số điện thoại, mô tả và chẩn đoán trước khi kiểm tra. API trả mã lỗi ổn định và tên trường liên quan. Bộ kiểm thử có ca tham số sai kiểu, serial trùng, sai quyền và chưa đăng nhập. |
| Báo giá và lịch sử | Hai yêu cầu lập báo giá đồng thời trả một 200 và một 409. Phiếu chỉ có một mốc phát hành. Các mốc có cùng thời điểm được sắp tiếp theo ID. |
| Khởi tạo dữ liệu demo | Đã bỏ thông tin đăng nhập mẫu khỏi thông báo log khi seed xong. Xác minh bằng đối chiếu mã nguồn. |

### Kết quả của bản đã sửa

Bộ kiểm thử HTTP đạt **84/84** trên PostgreSQL riêng. Maven chạy đạt **9/9** kiểm thử dịch vụ tệp đính kèm. Frontend đạt **5/5** kiểm thử ngày và build production thành công. Các ca tương tác dùng Playwright trên desktop 1440 × 900 và mobile 390 × 844. Các số đếm của ba bộ kiểm thử tự động được ghi riêng với các ca trình duyệt. [Kết quả kiểm thử HTTP](api-verification.json)
