# TechCare — Website Quản lý Bảo hành & Sửa chữa Thiết bị Điện tử (Đề 16)

Ứng dụng web Full-stack xây dựng bằng **React (Vite + Tailwind CSS)**, **Java Spring Boot 3 (Spring Security + JWT + JPA)** và **PostgreSQL 16**.

## Ảnh và video trong phiếu sửa chữa

- Khách có thể chọn tối đa 5 tệp khi tạo phiếu; xem trước và bỏ tệp trước khi gửi.
- Ảnh JPG/PNG/WebP tối đa 5 MB mỗi tệp; video MP4/WebM tối đa 20 MB; tổng tối đa 50 MB (1 MB = 1.048.576 byte).
- Backend kiểm tra số lượng, dung lượng, phần mở rộng và chữ ký định dạng. Không chuyển mã video; codec phải được trình duyệt hỗ trợ (khuyên dùng MP4 H.264 hoặc WebM VP8/VP9). Tệp bị lỗi có thể không phát được dù container hợp lệ.
- Khách sở hữu phiếu và kỹ thuật viên xem/tải tệp tại chi tiết phiếu. Các API tệp yêu cầu JWT và kiểm tra quyền sở hữu; tệp không được công khai qua static URL.
- `POST /api/repair-requests` vẫn hỗ trợ JSON cũ. Khi có tệp, dùng multipart: phần `request` là JSON (`Content-Type: application/json`) và các phần `files` là tệp. Lỗi tải lên rollback cả phiếu, metadata và dọn tệp đã ghi.
- `GET /api/repair-requests/{id}/attachments` lấy metadata; `GET /api/repair-requests/{id}/attachments/{attachmentId}/content` đọc nội dung, hỗ trợ Range và `Cache-Control: no-store`.
- PostgreSQL lưu metadata ở `repair_attachments`. Tệp lưu tại `UPLOAD_DIRECTORY` (mặc định `./uploads/repair-attachments`, tính từ thư mục chạy backend). Khi triển khai, đặt đường dẫn tuyệt đối/volume bền vững và sao lưu thư mục này cùng database. Thư mục upload đã được loại khỏi Git. Nếu tiến trình bị dừng đột ngột giữa lúc ghi tệp và commit, cần đối chiếu metadata để dọn tệp mồ côi.
- Chức năng hiện hỗ trợ đính kèm lúc tạo phiếu; chưa sửa/xóa tệp sau khi gửi.

## 1. Yêu cầu môi trường

- **Java JDK:** 17 hoặc 21
- **Maven:** 3.9+
- **Node.js:** 18+ (npm 9+)
- **PostgreSQL:** 16+ (có thể chạy nhanh qua Docker Compose)

## 2. Hướng dẫn chạy nhanh (3 bước)

### Bước 1: Khởi chạy cơ sở dữ liệu PostgreSQL
**Cách A — Dùng Docker Compose (Khuyên dùng):**
```bash
docker compose up -d
```

**Cách B — Dùng PostgreSQL cài sẵn trên máy (pgAdmin):**
1. Tạo database tên `warranty_db`, user `warranty_user`, mật khẩu `warranty_password` (hoặc chỉnh lại trong `backend/src/main/resources/application.yml`).
2. Không cần chạy tay `schema.sql` (Spring JPA `ddl-auto: update` sẽ tự tạo bảng và `DataInitializer` sẽ tự nạp dữ liệu mẫu khi database trống). File `database/schema.sql` vẫn được cung cấp để chạy trực tiếp hoặc chèn vào báo cáo.

### Bước 2: Chạy Back-end (Spring Boot)
```bash
cd backend
mvn spring-boot:run
```
- API chạy tại: `http://localhost:8080`
- Tài liệu Swagger UI: `http://localhost:8080/swagger-ui.html`

### Bước 3: Chạy Front-end (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
- Ứng dụng web mở tại: `http://localhost:5173`

## 3. Tài khoản Demo khởi tạo sẵn

| Vai trò | Email | Mật khẩu | Chức năng trải nghiệm |
| :--- | :--- | :--- | :--- |
| **Nhân viên kỹ thuật** | `tech@techcare.vn` | `123456` | Dashboard thống kê, tra cứu đa điều kiện, báo giá phiếu `PENDING`, cập nhật tiến độ, quản lý hãng & loại thiết bị |
| **Khách hàng 1** | `khach1@gmail.com` | `123456` | Quản lý thiết bị, gửi yêu cầu mới, duyệt/từ chối báo giá phiếu `REQ-202611-0001` đang ở trạng thái `QUOTED` |
| **Khách hàng 2** | `khach2@gmail.com` | `123456` | Kiểm thử chống IDOR (thử mở ID phiếu của Khách hàng 1 sẽ nhận `403 Forbidden`) |

## 4. Tài liệu kèm theo trong dự án
- `AGENTS.md`: Hướng dẫn cho AI Coding Agent hiểu cấu trúc, ràng buộc nghiệp vụ và kịch bản mở rộng nhanh 20 phút tại phòng thi.
- `frontend/AGENTS.md` và `DESIGN.md`: Bộ token, quy tắc giao diện và hệ thống thiết kế TechCare.
- `ARCHITECTURE.md`: Đặc tả kiến trúc 3 tầng, lược đồ CSDL, cơ chế bảo mật JWT/IDOR, State Machine và danh sách API.
- `postman/De16_Warranty_Repair_API.postman_collection.json`: Bộ test API đầy đủ để import vào Postman.

### Demo trên cổng 8081 với dữ liệu mẫu riêng

Chạy PostgreSQL rồi tạo cơ sở dữ liệu demo một lần:

```powershell
docker exec warranty_postgres createdb -U warranty_user techcare_demo
```

Từ thư mục dự án, chạy backend trong một terminal:

```powershell
$env:DB_URL='jdbc:postgresql://localhost:5432/techcare_demo'
$env:SERVER_PORT='8081'
.\scripts\dev.ps1 backend
```

Trong terminal thứ hai:

```powershell
$env:API_PROXY_TARGET='http://localhost:8081'
.\scripts\dev.ps1 frontend
```

Swagger và Postman dùng địa chỉ backend `http://localhost:8081`. DB demo trống được seed 5 phiếu. Dùng một DB khác cho các bài test tạo tài khoản và phiếu. Dữ liệu thời gian của phiên bản cũ được hiểu theo giờ Việt Nam khi nâng cấp sang `timestamptz`. Sequence hiện có tiếp tục từ số đã cấp.

## 5. Bản nâng cấp và kiểm thử

Xem [đối chiếu yêu cầu và cấu trúc triển khai](docs/IMPLEMENTATION.md). Giao diện có dashboard, menu mobile, timeline, modal hỗ trợ bàn phím và hiệu ứng tôn trọng tùy chọn giảm chuyển động. Token đăng xuất được thu hồi trong PostgreSQL; các thao tác đồng thời được kiểm soát bằng transaction, khóa hàng và ràng buộc duy nhất.

Trên Windows, từ thư mục dự án có thể dùng:

```powershell
.\scripts\dev.ps1 database
# Chạy trong hai terminal riêng:
.\scripts\dev.ps1 backend
.\scripts\dev.ps1 frontend
```

Đặt `JAVA_HOME` trỏ tới JDK 17/21 nếu máy chưa nhận Java. Maven Wrapper cần mạng ở lần tải Maven đầu tiên. `Ctrl+C` dừng tiến trình tại terminal tương ứng.

```powershell
cd frontend
npm test
npm run build
```

Kiểm tra API trên cơ sở dữ liệu **riêng** (script sẽ tạo dữ liệu kiểm thử):

```powershell
docker exec warranty_postgres createdb -U warranty_user warranty_verify
cd backend
$env:DB_URL='jdbc:postgresql://localhost:5432/warranty_verify'
$env:SERVER_PORT='8081'
mvn spring-boot:run
# Terminal khác, tại thư mục gốc dự án:
python scripts/verify_api.py --base http://localhost:8081/api
```

Báo cáo: [API verification](docs/api-verification.json). Script kiểm tra phân quyền, quyền sở hữu, ngày/serial, báo giá, chuyển trạng thái, nhật ký, thống kê và hai thao tác gửi đồng thời. Kiểm tra thu hồi token qua lần khởi động lại: `python scripts/verify_restart.py prepare`, khởi động lại backend test, rồi `python scripts/verify_restart.py assert`.

Để frontend kiểm tra backend ở cổng 8081: đặt `$env:API_PROXY_TARGET='http://localhost:8081'` trước `npm run dev`. Bỏ các biến môi trường test khi chạy lại dữ liệu chính, hoặc mở terminal mới.

Các biến môi trường backend: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `SERVER_PORT`, `JWT_SECRET`, `JWT_EXPIRATION_MS`, `CORS_ORIGINS`. Mật khẩu đăng ký mới tối thiểu 8 ký tự và không vượt 72 byte UTF-8; tài khoản mẫu giữ mật khẩu demo để tương thích dữ liệu hiện có.
