# ARCHITECTURE.md — Kiến trúc Hệ thống TechCare (Đề 16)

## 1. Tổng quan Kiến trúc 3 tầng (3-Tier Client-Server)

Hệ thống **Quản lý Bảo hành và Sửa chữa Thiết bị Điện tử (Đề 16)** áp dụng mô hình phân tách hoàn toàn giữa Front-end SPA và Back-end REST API:

```text
+-----------------------------------+        HTTPS / JSON / JWT        +-----------------------------------------+
|     PRESENTATION LAYER (SPA)      | <------------------------------> |      BUSINESS LAYER (SPRING BOOT 3)     |
|  React 18 + Vite + Tailwind CSS   |                                  |  Spring Security + JWT + Blacklist      |
|  - AuthContext & ProtectedRoute   |                                  |  REST Controllers + Bean Validation     |
|  - Axios Interceptor (401/403/409)|                                  |  Services + State Machine + IDOR Guard  |
|  - Recharts Dashboard & Timeline  |                                  |  DtoMapper + GlobalExceptionHandler     |
+-----------------------------------+                                  +--------------------+--------------------+
                                                                                            |
                                                                                            | JDBC / Hibernate ORM
                                                                                            v
                                                                       +--------------------+--------------------+
                                                                       |       DATA LAYER (POSTGRESQL 16)        |
                                                                       |  6 Bảng 3NF: users, brands,             |
                                                                       |  device_categories, customer_devices,   |
                                                                       |  repair_requests, repair_status_logs    |
                                                                       |  Ràng buộc: PK, FK, UNIQUE, CHECK, IDX  |
                                                                       +-----------------------------------------+
```

---

## 2. Thiết kế Cơ sở dữ liệu (6 Bảng chuẩn hóa 3NF)

| Bảng | Khóa chính | Khóa ngoại & Quan hệ | Ràng buộc toàn vẹn trọng yếu |
| :--- | :--- | :--- | :--- |
| `users` | `id` | — | `email UNIQUE`, `role IN ('CUSTOMER', 'TECHNICIAN')`, mật khẩu lưu dạng BCrypt (`password_hash`). |
| `brands` | `id` | — | `name UNIQUE`. Không cho xóa nếu có thiết bị tham chiếu (`ON DELETE RESTRICT`). |
| `device_categories` | `id` | — | `name UNIQUE`, `default_warranty_months >= 0`. Lưu chính sách bảo hành tham khảo. |
| `customer_devices` | `id` | `customer_id → users`, `brand_id → brands`, `category_id → device_categories` | `serial_number UNIQUE` toàn hệ thống, `CHECK (warranty_end_date >= purchase_date)`. |
| `repair_requests` | `id` | `customer_id → users`, `device_id → customer_devices`, `technician_id → users (NULL)` | `request_code UNIQUE`, `estimated_cost >= 0`, kiểm soát `severity`, `warranty_status`, `quote_status`, `status`. |
| `repair_status_logs` | `id` | `request_id → repair_requests (CASCADE)`, `updated_by → users` | Lưu vết lịch sử mọi mốc chuyển trạng thái kèm thời điểm và ghi chú. |

### Chỉ mục (Indexes)
- `idx_devices_customer_id`, `idx_devices_category_id` — tối ưu lấy danh sách thiết bị theo khách và lọc theo loại.
- `idx_requests_status`, `idx_requests_created_at` — tối ưu tra cứu phiếu và thống kê theo tháng.
- `idx_logs_request_id` — tối ưu tải dòng thời gian lịch sử phiếu.

---

## 3. Luồng Xác thực, Phân quyền & Phòng chống IDOR

1. **Đăng ký (`POST /api/auth/register`):** Băm mật khẩu với `BCryptPasswordEncoder(10)`. Ép cứng `role = Role.CUSTOMER`. Kiểm tra trùng email (`409`).
2. **Đăng nhập (`POST /api/auth/login`):** Xác thực qua `AuthenticationManager`, phát hành JWT HMAC-SHA256 (thời hạn 24h) chứa `email`, `userId`, `role`.
3. **Xác thực mỗi request (`JwtAuthenticationFilter`):** Đọc `Authorization: Bearer <token>`, kiểm tra `!tokenBlacklistService.isBlacklisted(token)` và chữ ký hợp lệ trước khi nạp `CustomUserDetails` vào `SecurityContextHolder`.
4. **Đăng xuất (`POST /api/auth/logout`):** `TokenBlacklistService` lưu SHA-256 của token và hạn sử dụng vào bảng PostgreSQL `revoked_tokens`; dọn bản ghi hết hạn khi đăng xuất. Token cũ bị chặn với `401 Unauthorized`, kể cả sau khi khởi động lại backend. Mỗi JWT có `jti` riêng, tránh phát hành lại cùng token trong một giây.
5. **Phân quyền vai trò (RBAC):** Sử dụng `@PreAuthorize("hasRole('TECHNICIAN')")` và `@PreAuthorize("hasRole('CUSTOMER')")` ở tầng Controller.
6. **Phòng chống IDOR (Ownership Enforcement):** Tầng `CustomerDeviceService` và `RepairRequestService` luôn đối chiếu `resource.customer.id == currentUser.id` đối với người dùng vai trò `CUSTOMER`. Nếu sai chủ sở hữu → trả `403 Forbidden`.

---

## 4. Máy trạng thái phiếu sửa chữa (State Machine)

```text
  [CUSTOMER tạo phiếu]
          |
          v
      (PENDING)  ---[TECHNICIAN kiểm tra & lập báo giá]--->  (QUOTED / PENDING_APPROVAL)
                                                                  /                \
                                          [CUSTOMER: ACCEPT]     /                  \   [CUSTOMER: REJECT]
                                                                v                    v
                                                         (IN_PROGRESS)          (CANCELLED)
                                                               |               [Kết thúc - Không tính doanh thu]
                                      [TECHNICIAN sửa xong,    |
                                       lưu completed_at]       v
                                                          (COMPLETED)
                                                               |
                                      [TECHNICIAN bàn giao]    v
                                                          (DELIVERED)
                                                        [Kết thúc]
```

Mọi chuyển đổi không nằm trong đồ thị trên đều ném `BusinessException` (`400 Bad Request`).

---

## 5. Đặc tả RESTful API

| Nhóm | Method & Endpoint | Quyền | Ghi chú |
| :--- | :--- | :--- | :--- |
| Auth | `POST /api/auth/register`, `/login`, `/logout` | Public / Auth | Trả `AuthResponse` (JWT + User) |
| Profile | `GET`, `PUT /api/users/me` | Auth | Chỉ sửa `fullName`, `phone`, `address` |
| Brands | `GET /api/brands`, `POST/PUT/DELETE /api/brands/{id}` | Auth / TECH | Chặn xóa nếu đang có thiết bị liên kết |
| Categories | `GET /api/categories`, `POST/PUT/DELETE /api/categories/{id}` | Auth / TECH | Kèm số tháng & chính sách BH tham khảo |
| Devices | `GET /api/devices/my`, `POST /api/devices`, `PUT/DELETE /api/devices/{id}` | CUSTOMER | Kiểm tra chủ sở hữu & Serial duy nhất (`409`) |
| Devices | `GET /api/devices` | TECHNICIAN | Tra cứu toàn bộ thiết bị theo serial/khách/loại |
| Requests | `POST /api/repair-requests`, `GET /api/repair-requests/my` | CUSTOMER | Tự sinh `REQ-YYYYMM-XXXX`, kiểm tra sở hữu thiết bị |
| Requests | `GET /api/repair-requests` | TECHNICIAN | Lọc đa điều kiện (`code`, `customerName`, `categoryId`, `status`) + phân trang |
| Requests | `GET /api/repair-requests/{id}` | Auth | Trả chi tiết + `statusLogs`; chống IDOR với `CUSTOMER` |
| Quote | `PUT /api/repair-requests/{id}/quote` | TECHNICIAN | Chỉ hợp lệ từ `PENDING` → `QUOTED` |
| Quote | `PATCH /api/repair-requests/{id}/quote-response` | CUSTOMER | `ACCEPT` → `IN_PROGRESS` hoặc `REJECT` → `CANCELLED` |
| Progress | `PATCH /api/repair-requests/{id}/status` | TECHNICIAN | `IN_PROGRESS → COMPLETED` (lưu `completed_at`) → `DELIVERED` |
| Stats | `GET /api/statistics/overview`, `/monthly?year=2026` | TECHNICIAN | Tổng phiếu, hoàn thành, giờ TB, chi phí được duyệt & 12 tháng |

---

## 6. Kiến trúc Front-end & Xử lý lỗi

- **Axios Interceptor (`src/api/axiosClient.js`):** Tự động gắn `Authorization: Bearer <token>`; tự động đăng xuất và điều hướng về `/login?expired=1` khi gặp `401 Unauthorized`.
- **ProtectedRoute (`src/components/ProtectedRoute.jsx`):** Tách biệt hoàn toàn tuyến đường `/customer/*` và `/tech/*`; điều hướng về `/403` nếu truy cập trái vai trò.
- **Validation hai lớp:** Kiểm tra tức thì trên biểu mẫu bằng `react-hook-form`, đồng thời hiển thị nguyên văn `message` từ `GlobalExceptionHandler` khi thao tác bị từ chối ở tầng server (trùng Serial, trùng Email, xóa danh mục đang dùng, chuyển trạng thái sai thứ tự).
