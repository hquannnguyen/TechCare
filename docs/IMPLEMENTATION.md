# TechCare — Bản triển khai Đề 16

Stack: React 18, Vite, Tailwind CSS, Spring Boot 3, Spring Security, Spring Data JPA, PostgreSQL. Giao diện dùng dữ liệu REST API thực; không có dữ liệu nghiệp vụ giả ở frontend.

## Phạm vi chức năng

| Yêu cầu đề bài | Phần triển khai |
|---|---|
| Đăng ký, đăng nhập, đăng xuất | BCrypt; JWT; chỉ cấp CUSTOMER khi tự đăng ký; lưu hash token bị thu hồi trong PostgreSQL |
| Tài khoản và hồ sơ | Xem/sửa họ tên, số điện thoại, địa chỉ; email gắn với tài khoản đăng nhập |
| Phân quyền | CUSTOMER và TECHNICIAN; kiểm tra vai trò tại API; kiểm tra quyền sở hữu tại service |
| Hãng và loại thiết bị | Kỹ thuật viên thêm/sửa; quản lý mô tả, số tháng và chính sách bảo hành tham khảo; không xóa danh mục đang được dùng |
| Thiết bị khách hàng | Đăng ký tên, hãng, loại, model, serial, ngày mua, hạn bảo hành; serial chuẩn hóa và duy nhất toàn hệ thống |
| Tiếp nhận thiết bị | Trang Hồ sơ thiết bị cho kỹ thuật viên; lọc theo serial, chủ sở hữu, loại; thông tin thiết bị có trong phiếu |
| Gửi yêu cầu | Mô tả lỗi, mức độ ảnh hưởng; mã do máy chủ cấp; thời điểm tạo; trạng thái Chờ tiếp nhận |
| Kiểm tra và báo giá | Ghi kết quả kiểm tra, nguyên nhân, điều kiện bảo hành, chi phí dự kiến và ghi chú |
| Phản hồi báo giá | Chủ phiếu đồng ý hoặc từ chối; không được sửa báo giá đã công bố; quyết định chỉ áp dụng một lần |
| Theo dõi xử lý | Đang sửa → Đã sửa xong → Đã bàn giao; nhật ký có thời điểm, người thực hiện và ghi chú |
| Tra cứu | Mã phiếu, tên khách/SĐT/serial, loại thiết bị, trạng thái; kết hợp bộ lọc, phân trang |
| Thống kê | Số yêu cầu theo tháng; phiếu hoàn thành; giờ xử lý trung bình; tổng giá trị báo giá được chấp nhận |
| Kiểm tra biểu mẫu | Kiểm tra cả React và máy chủ; giải thích lỗi quyền, dữ liệu, trạng thái, trùng và kết nối |

## Quy tắc nghiệp vụ bổ sung

- Mỗi thiết bị chỉ có một phiếu chưa kết thúc, bao gồm phiếu đã sửa xong nhưng chưa bàn giao. PostgreSQL có unique index có điều kiện; service khóa hàng thiết bị khi tạo phiếu.
- Thiết bị đã có lịch sử sửa chữa không được sửa thông tin hoặc xóa để giữ tính nhất quán của lịch sử.
- Khách đồng ý báo giá chuyển phiếu sang Đang sửa. Kỹ thuật viên cập nhật Đã sửa xong và Đã bàn giao. Khách từ chối chuyển phiếu sang Đã từ chối sửa chữa (`CANCELLED`).
- Các cập nhật trạng thái và nhật ký nằm trong cùng transaction. Khóa hàng phiếu ngăn hai người áp dụng trạng thái cùng lúc.
- Mã phiếu dùng PostgreSQL sequence, định dạng `REQ-YYYYMM-NNNN`, phần số có thể dài hơn bốn chữ số. Sequence không đặt lại theo tháng và có thể có khoảng trống sau rollback.
- Còn thời hạn bảo hành không đồng nghĩa chắc chắn được bảo hành. Kỹ thuật viên kết luận dựa trên kiểm tra; hệ thống từ chối chọn áp dụng bảo hành nếu đã hết hạn.
- Tổng chi phí được chấp nhận không phải doanh thu đã thu. Hệ thống chưa có chức năng thanh toán.
- Số phiếu hoàn thành gồm `COMPLETED` và `DELIVERED`; thời gian trung bình tính từ lúc gửi đến `completedAt`. Biểu đồ nhóm theo tháng **tạo phiếu**, không theo tháng bàn giao hoặc tháng nhận tiền.

## Cấu trúc và điểm mở rộng

```text
backend/src/main/java/com/warranty/system/
  controller/    REST endpoints, validation và quyền vai trò
  service/       Nghiệp vụ, sở hữu dữ liệu và transaction
  repository/    JPA, tìm kiếm và truy vấn thống kê PostgreSQL
  entity/        Mô hình lưu trữ, enum, RevokedToken
  dto/           Hợp đồng request/response tách khỏi entity
  mapper/        Chuyển entity sang response an toàn
  security/      JWT, BCrypt integration và thu hồi token
  exception/     Chuẩn lỗi JSON và HTTP status
  config/        Security, CORS, dữ liệu mẫu
frontend/src/
  api/           Axios, token, lỗi kết nối và REST clients
  components/    Layout, modal, confirm, trạng thái, timeline
  context/       Phiên đăng nhập và thông báo
  hooks/         Tùy chọn giảm chuyển động
  pages/         auth, customer, tech, shared
  utils/         Định dạng và tính ngày bảo hành
scripts/         Chạy dự án, kiểm tra API thực
```

Muốn thêm bộ lọc: cập nhật controller → service Specification → API params → trang tra cứu. Muốn thêm trạng thái: cập nhật enum → service chuyển trạng thái → nhật ký → nhãn và nút tương ứng trên hai giao diện → kịch bản kiểm thử.

## Thiết kế giao diện

Áp dụng hướng dẫn `ui-ux-pro-max`, `frontend-design`, `ui-styling`: nền sáng, sidebar xanh đen, điểm nhấn cobalt, font Plus Jakarta Sans và mã số JetBrains Mono. Layout thích ứng desktop/mobile; menu mobile dùng dialog; biểu mẫu có nhãn; thông báo tải lỗi có nút thử lại.

Chuyển trang, mở dialog, hover nút và biểu đồ có hiệu ứng ngắn. `prefers-reduced-motion` tắt CSS motion; hook riêng tắt animation JavaScript của Recharts. Modal dùng native dialog để khóa focus và nền; Escape đóng nếu không đang gửi. Dashboard được tải riêng bằng React.lazy để trang đăng nhập không phải tải thư viện biểu đồ.

## Kiểm thử và giới hạn

- `scripts/verify_api.py` kiểm tra HTTP thực qua Spring Security, JPA và PostgreSQL riêng; báo cáo tại `docs/api-verification.json`.
- `frontend/src/utils/dates.test.js`: cuối tháng, năm nhuận, bảo hành 0 tháng, ngày gần nửa đêm.
- Đã kiểm tra trực tiếp trên trình duyệt ở desktop 1440px và mobile 390px: đăng nhập hai vai trò, menu, dashboard, danh mục, modal và đăng ký thiết bị.
- Dữ liệu mẫu chỉ dành cho học tập. Thông tin nhóm và kết quả kiểm thử trong báo cáo học phần cần do nhóm xác nhận; SRS không thay thế báo cáo kết quả thực hiện.
- Chưa bao gồm thanh toán, kho linh kiện, email/SMS, upload ảnh, xác thực email hoặc quên mật khẩu: các mục này không nằm trong đề bắt buộc.
- Cấu hình phát triển dùng `ddl-auto: update` và init SQL bổ sung. Nếu dữ liệu cũ đã vi phạm unique index, phải rà dữ liệu trước khi chạy; hệ thống không tự xóa để sửa trùng.
- Thời điểm nghiệp vụ dùng `LocalDateTime` theo timezone máy chủ. Khi triển khai nhóm thống nhất timezone Asia/Ho_Chi_Minh; chưa phải mô hình nhiều múi giờ.
- Phiên đăng nhập lưu ở localStorage theo thiết kế hiện tại. Trước triển khai Internet thực tế cần cấu hình HTTPS, secret riêng, tài khoản thật và quy trình migration/backup; không dùng thông tin demo.
