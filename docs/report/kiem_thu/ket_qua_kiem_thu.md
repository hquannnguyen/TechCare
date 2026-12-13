# Kết quả kiểm thử API — TechCare

- Thời điểm chạy: 14/12/2026 00:27
- Máy chủ: `http://localhost:8081`
- Kết quả: **24/24 ca đạt**

| Mã | Chức năng | Kịch bản | Kết quả mong đợi | Kết quả thực tế | Đánh giá |
|---|---|---|---|---|---|
| TC-01 | Đăng ký | Gửi kèm trường role = TECHNICIAN | 400, không tạo tài khoản quyền cao | 400, tài khoản không được tạo — “Dữ liệu không hợp lệ. Kiểm tra trường bắt buộc, kiểu dữ liệu và giá trị được phép.” | Đạt |
| TC-02 | Đăng ký | Email đã tồn tại (khác hoa/thường) | 409, thông báo email đã dùng | 409 — “Email 'khach1@gmail.com' đã được sử dụng trong hệ thống.” | Đạt |
| TC-03 | Đăng nhập | Sai mật khẩu | 401, thông báo chung | 401 — “Email hoặc mật khẩu không chính xác” | Đạt |
| TC-04 | Đăng xuất | Dùng lại token sau khi đăng xuất | 401 | 401 — “Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.” | Đạt |
| TC-05 | Danh mục | Khách hàng gọi API thêm hãng | 403 | 403 — “Bạn không có quyền thực hiện thao tác này” | Đạt |
| TC-06 | Danh mục | Thêm hãng trùng tên (khác hoa/thường) | 409 | 409 — “Hãng sản xuất 'aPPLE' đã tồn tại.” | Đạt |
| TC-07 | Thiết bị | Serial trùng sau chuẩn hóa | 409, không lộ chủ thiết bị | 409 — “Số serial 'W06-1214002755-A' đã được đăng ký cho một thiết bị khác trong hệ thống.” | Đạt |
| TC-08 | Thiết bị | Ngày hết hạn trước ngày mua | 400 | 400 — “Ngày hết hạn bảo hành không được nhỏ hơn ngày mua thiết bị.” | Đạt |
| TC-09 | Thiết bị | Khách A sửa/xóa thiết bị khách B | 403 | 403, PUT và DELETE đều bị chặn — “Bạn không có quyền chỉnh sửa thiết bị của khách hàng khác.” | Đạt |
| TC-10 | Gửi yêu cầu | Tạo phiếu cho thiết bị người khác | 403 | 403 — “Bạn chỉ có thể gửi yêu cầu sửa chữa cho thiết bị thuộc sở hữu của mình.” | Đạt |
| TC-11 | Gửi yêu cầu | Phiếu thứ hai khi đang có phiếu mở | 409 | 409 — “Thiết bị đang có yêu cầu chưa kết thúc.” | Đạt |
| TC-12 | Gửi yêu cầu | Tạo phiếu hợp lệ | 201, mã REQ-YYYYMM-NNNN, PENDING | 201, mã REQ-202612-10006, PENDING | Đạt |
| TC-13 | Báo giá | Chi phí âm | 400 | 400 — “Chi phí dự kiến phải lớn hơn hoặc bằng 0 estimatedCost: Chi phí dự kiến phải lớn hơn hoặc bằng 0” | Đạt |
| TC-14 | Báo giá | Thiết bị hết hạn nhưng chọn IN_WARRANTY | 400 | 400 — “Thiết bị đã hết thời hạn bảo hành. Vui lòng kiểm tra lại báo giá.” | Đạt |
| TC-15 | Báo giá | Báo giá lại phiếu đã QUOTED | 400 | 400 — “Chỉ có thể tiếp nhận và lập báo giá cho phiếu đang ở trạng thái 'Chờ tiếp nhận' (PENDING).” | Đạt |
| TC-16 | Phản hồi | KTV hoặc khách khác phản hồi thay | 403 | 403, KTV và khách khác đều bị chặn — “Bạn không có quyền thực hiện thao tác này” | Đạt |
| TC-17 | Phản hồi | Chủ phiếu ACCEPT | 200, IN_PROGRESS / ACCEPTED | 200, IN_PROGRESS / ACCEPTED | Đạt |
| TC-18 | Tiến độ | IN_PROGRESS → DELIVERED (bỏ bước) | 400 | 400 — “Không thể chuyển trạng thái từ 'IN_PROGRESS' sang 'DELIVERED'. Quy trình hợp lệ: Đang sửa (IN_PROGRESS) -> Đã sửa xong (COMPLETED) -> Đã bàn giao (DELIVERED).” | Đạt |
| TC-19 | Tiến độ | COMPLETED rồi DELIVERED | 200; completedAt giữ nguyên; đủ 5 log | 200 rồi 200, completedAt giữ nguyên, 5 log (PENDING → QUOTED → IN_PROGRESS → COMPLETED → DELIVERED) | Đạt |
| TC-20 | Tra cứu | Kết hợp tên khách + trạng thái | Chỉ trả phiếu thỏa cả hai điều kiện | 200, 4 phiếu, tất cả đúng khách và DELIVERED | Đạt |
| TC-21 | Thống kê | Khách hàng gọi API thống kê | 403 | 403 — “Bạn không có quyền thực hiện thao tác này” | Đạt |
| TC-22 | Thống kê | So sánh chỉ tiêu với dữ liệu thực | Đúng công thức bốn chỉ tiêu | API: 12 phiếu, 5 hoàn thành, 8.0 giờ TB, 4,770,000 đ; tự tính: 12, 5, 8.00, 4,770,000 đ | Đạt |
| TC-23 | Phản hồi | Chủ phiếu REJECT | 200, CANCELLED / REJECTED | 200, CANCELLED / REJECTED | Đạt |
| TC-24 | Phân quyền | Khách B mở chi tiết phiếu của khách A | 403 | 403 — “Bạn không có quyền xem phiếu sửa chữa của khách hàng khác.” | Đạt |
