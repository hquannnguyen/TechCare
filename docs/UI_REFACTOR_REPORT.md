# TechCare — Báo cáo refactor giao diện

Ngày hoàn tất: 30/11/2026 (Asia/Bangkok).

## Phạm vi và kết quả

- Đổi `AGENT.md` thành `AGENTS.md`; tạo `frontend/AGENTS.md` với bộ token và quy tắc UI do người dùng cung cấp. Hướng dẫn UI ở gốc dẫn tới file frontend để tránh mâu thuẫn palette cũ.
- Dùng nguyên bản `D:/Downloads/TechCare_logo.png` tại `frontend/public/brand/techcare-logo.png`. Khung CSS điều chỉnh phần hiển thị, không vẽ lại hoặc đổi màu logo. Nguồn được ghi trong `frontend/public/brand/PROVENANCE.md`.
- Đồng bộ canvas, parchment, card trắng, ink và terracotta; Lora cho tiêu đề/KPI, Plus Jakarta Sans cho UI, JetBrains Mono/tabular numbers cho dữ liệu.
- Nút chính dùng ink và chữ trắng: chữ trắng trên terracotta cố định chỉ đạt khoảng 4,22:1. Terracotta vẫn là accent duy nhất trong biểu đồ, focus, icon và nền nhấn.
- Không thêm dependency vào `package.json` hoặc `package-lock.json`.

## Ba lượt triển khai

| Lượt | Màn hình / thành phần | Thay đổi chính | Kiểm chứng |
|---|---|---|---|
| 1 | LoginPage, RegisterPage, AppLayout, ToastContext | AuthLayout chung, logo mới, sidebar/menu mobile, thông báo có nút đóng và tạm dừng theo tương tác | Production build đạt; desktop 1440×900 và mobile 390×844; validation, logout, Esc, scroll lock |
| 2 | TechDashboardPage, TechRequestsPage, TechRequestDetailPage, TechCategoriesPage | KPI rõ ràng, biểu đồ cùng palette và bảng dữ liệu thay thế, danh sách phiếu responsive, form báo giá, danh mục dạng hàng | Production build đạt; đủ hai viewport; bộ lọc PENDING, validation báo giá/danh mục, modal Esc |
| 3 | CustomerDevicesPage, CustomerRequestsPage, CustomerRequestDetailPage, ProfilePage | Hồ sơ thiết bị, danh sách lịch sử, báo giá cần phản hồi, timeline gọn, hồ sơ có label đúng | Production build đạt; đủ hai viewport; validation thiết bị/yêu cầu/hồ sơ, điền sẵn thiết bị, hủy xác nhận báo giá, route guard, reduced motion |

Trang `TechDevicesPage`, `ForbiddenPage` và các thành phần dùng chung cũng được đồng bộ để không để sót giao diện cũ. Bảng chuyển thành các mục có nhãn ở chiều rộng dưới 1280px, tránh ép nội dung khi sidebar chiếm diện tích. Kiểm tra bổ sung ở 768px và 1024px không phát hiện ô bảng bị cắt hoặc trang tràn ngang.

## Kiểm chứng bản cuối

- `npm run build` trong `frontend/`: đạt sau từng lượt và sau batch sửa cuối.
- `npm test` trong `frontend/`: 4/4 kiểm thử ngày bảo hành đạt.
- Playwright MCP: 11 bản ghi kiểm tra lượt 1, 16 lượt 2, 23 lượt 3 và 7 kiểm tra bổ sung. Các kết quả cuối không ghi nhận lỗi JavaScript/console trong các luồng đã chạy.
- Client validation dùng React Hook Form; modal native hỗ trợ Esc, focus và khóa scroll; media query reduced motion tắt motion.
- Đã kiểm tra form báo giá, cập nhật hoàn thành/bàn giao khi thiếu ghi chú, lọc theo trạng thái, tìm thiết bị không có kết quả, đăng xuất phải đăng nhập lại và chặn route sai vai trò.
- Kiểm tra báo giá chỉ mở và hủy hộp xác nhận. Không gửi các mutation tạo/xóa thiết bị, chấp nhận/từ chối báo giá hoặc đổi trạng thái trên dữ liệu mẫu trong đợt UI QA này. Vì vậy đây không phải lần kiểm thử lại toàn bộ nghiệp vụ backend.

Ảnh và kết quả máy đọc được ở `.build/ui-review/`:

- `round1-results.txt`, `round2-results.txt`, `round3-results.txt`, `final-results.txt`.
- `round1-*.png`, `round2-*.png`, `round3-*.png`, `final-requests-768.png`, `final-requests-1024.png`, `final-menu-mobile.png`.
- `preservation-checks.json` đối chiếu với bản sao trước refactor.
- `server-error-results.txt`: đăng nhập sai trả 401 và nội dung alert khớp nguyên văn `message` của Spring Boot. Lỗi HTTP này là tình huống từ chối có chủ ý, tách khỏi các kiểm tra giao diện thông thường.

## Bảo toàn API và phân quyền

`frontend/src/api/endpoints.js` giữ nguyên từng byte; SHA-256:

```text
65ED64CEC23CBCCCFDFEB4C71519EB39060EE9DE6B60A085ABFEFBF1A42D0C65
```

Axios client và AuthContext giữ nguyên. ProtectedRoute chỉ đổi hai class màu của trạng thái tải, giữ nguyên logic đăng nhập/allowedRoles. Các handler nghiệp vụ tiếp tục gọi các API sẵn có; server errors vẫn hiển thị qua `extractErrorMessage`. Backend không được chỉnh trong đợt refactor này.

## Review thiết kế và tài liệu

Áp dụng frontend-design, impeccable và Emil design engineering từ các skill có sẵn. Impeccable launcher không chạy được vì engine/cache không khả dụng; quá trình thực hiện dùng hướng dẫn đọc trực tiếp, không có concept seed hay comp đã được người dùng duyệt. Palette và typography là ràng buộc người dùng; bố cục là quyết định triển khai trong phạm vi được giao.

Reviewer độc lập yêu cầu bốn chỉnh sửa: ghi đúng nguồn quyết định thiết kế, tăng tương phản chữ nhỏ, đổi màu loading về token, bỏ viền nhấn một phía của workbench. Cả bốn được sửa, build và chụp lại. Verdict cuối: **ship cho bốn mục được chấm lại**, không diễn giải thành chứng nhận accessibility toàn ứng dụng.

Hệ thống thiết kế được ghi trong `DESIGN.md` và `.impeccable/design.json`, kèm các preview component không phụ thuộc framework. Font hiện tải qua Google Fonts; trình duyệt dùng fallback khi không kết nối được dịch vụ font.

## Mở ứng dụng

- Frontend: http://localhost:5173
- Backend: http://localhost:8080

Giữ frontend và backend đang chạy theo yêu cầu trước đó. Hai tài khoản demo: `tech@techcare.vn` và `khach1@gmail.com`, mật khẩu `123456`.
