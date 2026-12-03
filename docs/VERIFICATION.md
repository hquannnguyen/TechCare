# Kết quả kiểm tra bản triển khai

## Ngày 03/12/2026

Đã chạy đạt 84 ca HTTP trên PostgreSQL riêng, 9 ca backend về tệp đính kèm và 5 ca frontend về ngày. Bản frontend build production thành công. Sáu lỗi từ BUG-13 đến BUG-18 có tình huống tái hiện và kết quả kiểm chứng tại mục 5 của sổ lỗi. [Sổ lỗi](REVIEW_FINDINGS.md) · [Biên bản HTTP](api-verification.json)

## Ngày 29/11/2026

### Kiểm tra tự động

| Kiểm tra | Kết quả | Bằng chứng |
|---|---|---|
| REST API qua backend và PostgreSQL thực | 53 kiểm tra đạt | `api-verification.json`, `scripts/verify_api.py` |
| Token đăng xuất sau khi restart backend | Đạt, HTTP 401 | `restart-verification.txt`, `scripts/verify_restart.py` |
| Tính ngày bảo hành | 4 kiểm tra đạt | `npm test`, `frontend/src/utils/dates.test.js` |
| Frontend production build | Thành công | `npm run build`, kết quả tại `frontend/dist/` |
| Backend compile và đóng gói | Thành công | `mvn verify`, kết quả tại `backend/target/warranty-repair-system-1.0.0.jar` |
| SQL tham chiếu | Chạy thành công, có thể chạy lại | `database/schema.sql` trên database kiểm thử |

Maven verify xác minh biên dịch và đóng gói; kiểm thử nghiệp vụ backend được thực hiện bằng script HTTP riêng, không phải JUnit. Runtime chạy tại máy kiểm tra là Java 25; cấu hình target của dự án là Java 17. Dùng PostgreSQL trong container `warranty_postgres`, database riêng `warranty_verify_20261129`, backend cổng 8081.

Hai kiểm tra đồng thời dùng hai HTTP request cùng lúc: tạo phiếu trên cùng thiết bị nhận một 201 và một 409; chấp nhận cùng báo giá nhận một 200 và một 400. Nhật ký cuối cùng có đúng các mốc hợp lệ, không bị ghi quyết định hai lần.

### Kiểm tra giao diện thực tế

- Desktop 1440 × 960: đăng nhập kỹ thuật viên, dashboard có số liệu từ API, danh mục, mở modal.
- Mobile 390 × 844: không tràn ngang ở trang danh mục; menu đóng/mở và đăng xuất; modal thiết bị cuộn được.
- Khách hàng: đăng nhập, đăng ký thiết bị qua form, gửi yêu cầu từ thiết bị vừa tạo, xem báo giá, xác nhận đồng ý và thấy trạng thái/lịch sử cập nhật.
- Kiểm tra focus: modal có nền inert; hộp xác nhận tập trung vào nút Quay lại.

Các thao tác kiểm thử dùng dữ liệu demo trong database riêng. Database chính `warranty_db` không được dùng để tạo dữ liệu kiểm thử. Các kết quả trên là kiểm tra chức năng tại môi trường phát triển, không phải kiểm thử tải hoặc kiểm toán bảo mật production.
