# Tài liệu Thiết kế Hệ thống Chi tiết — TechCare (Đề 16)

**Hệ thống:** Website Quản lý Bảo hành và Sửa chữa Thiết bị Điện tử (**TechCare**)  
**Phiên bản tài liệu:** 1.0 (cập nhật theo mã nguồn hiện tại trên nhánh `develop`)  
**Múi giờ nghiệp vụ chuẩn:** `Asia/Ho_Chi_Minh` (`UTC+7`)  
**Công nghệ lõi:** React 18 + Vite 5 + Tailwind CSS 3 | Java 17 + Spring Boot 3.3.5 + Spring Security (JWT) + Spring Data JPA | PostgreSQL 16

---

## 1. Tổng quan & Phạm vi Chức năng (Functional Scope)

### 1.1. Mục tiêu bài toán
TechCare số hóa toàn bộ vòng đời tiếp nhận bảo hành và sửa chữa thiết bị điện tử giữa **Khách hàng** và **Trung tâm Kỹ thuật**, đảm bảo:
- Định danh duy nhất từng thiết bị theo số Serial (`serial_number`) trên toàn hệ thống.
- Kiểm soát quyền sở hữu tuyệt đối (chống IDOR) và phân quyền theo vai trò (RBAC).
- Minh bạch quy trình chẩn đoán — báo giá — khách hàng phê duyệt/từ chối — sửa chữa — bàn giao bằng máy trạng thái (State Machine) và nhật ký lịch sử bất biến (`repair_status_logs`).
- Cung cấp bằng chứng lỗi trực quan qua tệp đính kèm ảnh/video được kiểm tra chữ ký nhị phân (magic-byte & container inspection).
- Tổng hợp số liệu vận hành và doanh thu chính xác theo tháng/năm tại múi giờ Việt Nam.

### 1.2. Tác nhân hệ thống (Actors)

| Tác nhân | Vai trò (`Role`) | Mô tả trách nhiệm |
| :--- | :--- | :--- |
| **Khách hàng** | `CUSTOMER` | Tự đăng ký tài khoản; quản lý hồ sơ cá nhân; đăng ký/sửa/xóa thiết bị sở hữu; gửi yêu cầu sửa chữa kèm ảnh/video; duyệt hoặc từ chối báo giá; theo dõi tiến độ xử lý. |
| **Kỹ thuật viên** | `TECHNICIAN` | Quản trị danh mục Hãng sản xuất & Loại thiết bị; tra cứu toàn bộ thiết bị & phiếu sửa chữa đa điều kiện; kiểm tra thiết bị, chẩn đoán lỗi & lập báo giá; cập nhật tiến độ (`COMPLETED` → `DELIVERED`); xem Dashboard thống kê. |
| **Hệ thống / Tác nhân nền** | `System` | Sinh mã phiếu tuần tự `REQ-YYYYMM-XXXX`, xác thực JWT, kiểm tra blacklist token thu hồi, ghi nhật ký chuyển trạng thái, kiểm soát khóa hàng & phiên bản dữ liệu. |

### 1.3. Phạm vi Chức năng theo Module (Functional Matrix)

| Mã | Phân hệ | Chức năng chi tiết | Quyền | Ghi chú nghiệp vụ trọng yếu |
| :--- | :--- | :--- | :--- | :--- |
| **F-01** | Xác thực & Phiên | Đăng ký tài khoản (`POST /api/auth/register`) | Public | Ép cứng `role = CUSTOMER`, BCrypt(10), email trim+lowercase, mật khẩu 8–72 byte UTF-8. |
| **F-02** | Xác thực & Phiên | Đăng nhập & phát hành JWT (`POST /api/auth/login`) | Public | JWT HMAC-SHA256 thời hạn 24h, mỗi token có `jti` (UUID) riêng. |
| **F-03** | Xác thực & Phiên | Đăng xuất & thu hồi token (`POST /api/auth/logout`) | Auth | Lưu `SHA-256(token)` vào bảng `revoked_tokens` (bền vững qua restart). |
| **F-04** | Hồ sơ cá nhân | Xem & cập nhật hồ sơ (`GET/PUT /api/users/me`) | Auth | Chỉ sửa `fullName`, `phone`, `address`; kiểm soát `expectedUpdatedAt` (`409 PROFILE_CHANGED`). |
| **F-05** | Danh mục | Quản lý Hãng sản xuất (`/api/brands`) | Auth (GET), TECH (CUD) | Tên duy nhất (ignore-case/trim); khóa lạc quan `@Version` (`409 CATALOG_CHANGED`); chặn xóa nếu có thiết bị (`409 RESOURCE_IN_USE`). |
| **F-06** | Danh mục | Quản lý Loại thiết bị (`/api/categories`) | Auth (GET), TECH (CUD) | Lưu `defaultWarrantyMonths` (0–120) và chính sách BH; hỗ trợ `@Version`; chặn xóa khi đang dùng. |
| **F-07** | Thiết bị | Quản lý thiết bị cá nhân (`/api/devices/my`, `POST/PUT/DELETE`) | CUSTOMER | Serial duy nhất toàn hệ thống (trim+uppercase, `409 SERIAL_EXISTS`); `purchaseDate <= today`; `warrantyEndDate >= purchaseDate`; khóa sửa/xóa khi đã có lịch sử (`hasRequests`). |
| **F-08** | Thiết bị | Tra cứu toàn bộ thiết bị (`GET /api/devices`) | TECHNICIAN | Lọc theo `serialNumber` (literal substring), `customerId`, `categoryId`. |
| **F-09** | Phiếu sửa chữa | Gửi yêu cầu sửa chữa JSON hoặc Multipart (`/api/repair-requests`) | CUSTOMER | Khóa bi quan thiết bị; chỉ 1 phiếu mở tại một thời điểm (`409 OPEN_REQUEST_EXISTS`); tự sinh `REQ-YYYYMM-XXXX`; hỗ trợ tối đa 5 tệp (≤50MB). |
| **F-10** | Đính kèm | Xem danh sách & tải nội dung tệp đính kèm | Owner / TECH | Kiểm tra magic bytes (JPG/PNG/WebP) và cấu trúc khung hình MP4/WebM; hoàn tác giao dịch nếu ghi ổ đĩa lỗi. |
| **F-11** | Phiếu sửa chữa | Tra cứu đa điều kiện & Chi tiết phiếu | TECH (all), Owner (own) | Lọc theo `code`, `customerName` (tên/SĐT/serial), `categoryId`, `status`, phân trang (`size` 1–100); trả kèm `statusLogs`. |
| **F-12** | Báo giá | Tiếp nhận kiểm tra & lập báo giá (`PUT .../quote`) | TECHNICIAN | Chỉ hợp lệ từ `PENDING` → `QUOTED`; khóa bi quan; cấm chọn `IN_WARRANTY` nếu thiết bị hết hạn BH (BR-11); hỗ trợ tiền 2 chữ số thập phân. |
| **F-13** | Báo giá | Khách hàng duyệt/từ chối báo giá (`PATCH .../quote-response`) | CUSTOMER Owner | `ACCEPT` → `IN_PROGRESS` (`ACCEPTED`); `REJECT` → `CANCELLED` (`REJECTED`). |
| **F-14** | Tiến độ | Cập nhật sửa xong & bàn giao (`PATCH .../status`) | TECHNICIAN | Chỉ hợp lệ `IN_PROGRESS → COMPLETED` (ghi `completedAt`) và `COMPLETED → DELIVERED`. |
| **F-15** | Thống kê | Tổng quan KPI & Biểu đồ 12 tháng (`/api/statistics/*`) | TECHNICIAN | `completedRequests = COMPLETED + DELIVERED`; `totalAcceptedCost` chỉ cộng `quote_status = ACCEPTED`; nhóm tháng theo `Asia/Ho_Chi_Minh`. |

### 1.4. Ngoài phạm vi (Out of Scope)
- Thanh toán trực tuyến (VNPAY, MoMo, thẻ ngân hàng) và xuất hóa đơn GTGT.
- Gửi thông báo qua Email/SMS/Push Notification khi đổi trạng thái.
- Quản lý kho linh kiện, nhập xuất tồn và chấm công/tính lương kỹ thuật viên.
- Tự đăng ký tài khoản kỹ thuật viên qua giao diện công khai (tài khoản `TECHNICIAN` được khởi tạo nội bộ).

### 1.5. Quy tắc Nghiệp vụ & Bất biến Bảo mật (Business Rules & Invariants)
- **BR-01 (An toàn vai trò):** `POST /api/auth/register` luôn gán `Role.CUSTOMER`; `spring.jackson.deserialization.fail-on-unknown-properties: true` chặn mọi trường lạ như `role`.
- **BR-02 (Băm mật khẩu & ẩn dữ liệu nhạy cảm):** Mật khẩu băm bằng `BCryptPasswordEncoder(10)` (tối đa 72 byte UTF-8). Không trả `passwordHash` trong bất kỳ DTO nào.
- **BR-03 (Chống IDOR tuyệt đối):** Tài khoản `CUSTOMER` chỉ thao tác được trên `CustomerDevice` và `RepairRequest` (bao gồm cả tệp đính kèm) có `customer.id == currentUser.id`; sai chủ sở hữu trả `403 FORBIDDEN`.
- **BR-04 (Duy nhất Serial):** `customer_devices.serial_number` được chuẩn hóa `trim().toUpperCase()` và bảo vệ bằng chỉ mục `uq_devices_serial_normalized`.
- **BR-05 (Tính hợp lệ ngày bảo hành):** `purchaseDate <= LocalDate.now(Asia/Ho_Chi_Minh)` và `warrantyEndDate >= purchaseDate`.
- **BR-06 (Khóa lịch sử thiết bị):** Thiết bị đã từng phát sinh `RepairRequest` không thể chỉnh sửa hoặc xóa (`409 DEVICE_HAS_HISTORY`); mỗi thiết bị chỉ có tối đa 1 phiếu mở tại một thời điểm (`uq_device_open_request`).
- **BR-07 (Chặt chẽ máy trạng thái & Audit Trail):** Mọi chuyển đổi trạng thái hợp lệ đều phải đi qua khóa hàng `PESSIMISTIC_WRITE` và ghi 1 bản ghi vào `repair_status_logs`.
- **BR-10 (Mã phiếu tuần tự):** Sinh theo định dạng `REQ-YYYYMM-NNNN` từ chuỗi `repair_request_code_seq` và múi giờ Việt Nam.
- **BR-11 (Ràng buộc bảo hành khi báo giá):** Không được chọn `WarrantyStatus.IN_WARRANTY` nếu `device.warrantyEndDate < today` (`400 VALIDATION_ERROR`).
- **BR-13 (Tìm kiếm chuỗi con nguyên nghĩa):** Ký tự `%` và `_` do người dùng nhập vào ô tìm kiếm được escape bằng `LiteralSearch` (`!` escape char) để không biến thành wildcard SQL.

---

## 2. Kiến trúc Hệ thống (System Architecture)

### 2.1. Sơ đồ Kiến trúc 3 Tầng (3-Tier Client-Server)

```mermaid
flowchart TB
    subgraph Client["Tầng Trình bày - Presentation Layer (React 18 SPA)"]
        UI["Pages & Components (Auth, Customer, Tech)"]
        Router["React Router 6 + ProtectedRoute + AuthContext"]
        Http["Axios Client + Interceptors (JWT Bearer, 401 Redirect)"]
        UI --> Router --> Http
    end

    subgraph Server["Tầng Nghiệp vụ - Business Layer (Spring Boot 3.3.5)"]
        SecFilter["JwtAuthenticationFilter + TokenBlacklistService"]
        Ctrl["REST Controllers + Bean Validation (@Valid, @Validated)"]
        Svc["Service Layer (State Machine, IDOR Guard, Locks, Attachment Check)"]
        Mapper["DtoMapper + GlobalExceptionHandler (@RestControllerAdvice)"]
        SecFilter --> Ctrl --> Svc --> Mapper
    end

    subgraph Data["Tầng Dữ liệu - Data Layer"]
        PG["PostgreSQL 16 (8 Bảng 3NF, Sequence, Partial/Unique Indexes)"]
        FS["Local File Storage (./uploads/repair-attachments)"]
    end

    Http -- "HTTPS / JSON / Multipart + JWT Bearer" --> SecFilter
    Svc -- "Spring Data JPA / Hibernate ORM / Pessimistic & Optimistic Lock" --> PG
    Svc -- "Streaming File I/O + Rollback Cleanup" --> FS
```

### 2.2. Kiến trúc Front-end (Presentation Layer)
- **Định tuyến & Bảo vệ tuyến (`App.jsx`, `ProtectedRoute.jsx`):**
  - Nhóm Public: `/login`, `/register` (gắn `AuthLayout` chia 2 cột + hoạt ảnh quy trình sửa chữa tôn trọng `prefers-reduced-motion`).
  - Nhóm Chung: `/profile`, `/403`.
  - Nhóm `CUSTOMER`: `/customer/devices` (lazy-loaded), `/customer/requests`, `/customer/requests/:id`.
  - Nhóm `TECHNICIAN`: `/tech/dashboard` (lazy-loaded), `/tech/requests`, `/tech/requests/:id`, `/tech/devices`, `/tech/categories`.
  - Xử lý lỗi khởi động phiên: cả `RootRedirect` và `ProtectedRoute` hiển thị trạng thái đang tải và màn hình `ErrorState` kèm nút **Thử lại** khi `GET /api/users/me` lỗi mạng/503.
- **Quản lý phiên & đồng bộ đa tab (`AuthContext.jsx`, `axiosClient.js`):**
  - Lưu `techcare_token` và `techcare_user` trong `localStorage`; lắng nghe sự kiện `storage` để đồng bộ đăng nhập/đăng xuất giữa các tab trình duyệt.
  - Axios Request Interceptor tự chèn `Authorization: Bearer <token>`; Response Interceptor tự xóa phiên và điều hướng `/login?expired=1` khi nhận `401` (tránh ghi đè phiên mới nếu token đã đổi).
- **Hệ thống Thiết kế & Trải nghiệm (`frontend/AGENTS.md`, `tailwind.config.js`, `workspace.css`, `motion.css`):**
  - Bảng màu khóa cứng: Canvas `#FAF9F5`, Parchment `#F2F0EA`, Surface `#FFFFFF`, Primary Ink `#141413`, Accent Terracotta `#C45D3A`.
  - Font chữ: `Lora` (tiêu đề & số KPI lớn), `Plus Jakarta Sans` (UI/body), `JetBrains Mono` + `tabular-nums` (mã `REQ-`, `SN-`, ngày giờ, tiền VNĐ).
  - Modal dùng thẻ native `<dialog>` (`Modal.jsx`) hỗ trợ focus trap, phím `Esc`, khóa cuộn nền.

### 2.3. Kiến trúc Bảo mật & Kiểm soát Đồng thời (Security & Concurrency)
- **JWT & Thu hồi bền vững:** `JwtTokenProvider` ký bằng HMAC-SHA256 với `jti` duy nhất. Khi đăng xuất, `TokenBlacklistService` lưu `SHA-256(token)` và `expiresAt` vào bảng `revoked_tokens` và dọn các token đã hết hạn.
- **Chống xung đột cập nhật (Optimistic Locking):**
  - `Brand`, `DeviceCategory`, `CustomerDevice` dùng cột `@Version` (`expectedVersion`).
  - `User` kiểm tra mốc `expectedUpdatedAt` dưới khóa `findByIdForUpdate`.
  - Khi dữ liệu đã thay đổi ở tab/phiên khác, server trả `409 Conflict` (`CATALOG_CHANGED`, `DEVICE_CHANGED`, `PROFILE_CHANGED`) và UI cung cấp nút tải lại bản mới nhất.
- **Khóa bi quan (Pessimistic Locking):** `CustomerDeviceRepository.findLockedById` và `RepairRequestRepository.findLockedById` dùng `LockModeType.PESSIMISTIC_WRITE` khi tạo phiếu, lập báo giá, phản hồi báo giá và chuyển trạng thái nhằm ngăn hai giao dịch đồng thời tạo phiếu kép hoặc báo giá 2 lần.

---

## 3. Thiết kế Cơ sở dữ liệu & Sơ đồ ERD

### 3.1. Sơ đồ Thực thể Quan hệ (Entity-Relationship Diagram — 8 Bảng)

```mermaid
erDiagram
    USERS ||--o{ CUSTOMER_DEVICES : "owns (customer_id)"
    BRANDS ||--o{ CUSTOMER_DEVICES : "classifies (brand_id)"
    DEVICE_CATEGORIES ||--o{ CUSTOMER_DEVICES : "categorizes (category_id)"
    USERS ||--o{ REPAIR_REQUESTS : "submits (customer_id)"
    USERS |o--o{ REPAIR_REQUESTS : "handles (technician_id)"
    CUSTOMER_DEVICES ||--o{ REPAIR_REQUESTS : "subject_of (device_id)"
    REPAIR_REQUESTS ||--|{ REPAIR_STATUS_LOGS : "audits (request_id)"
    USERS ||--o{ REPAIR_STATUS_LOGS : "updates (updated_by)"
    REPAIR_REQUESTS ||--o{ REPAIR_ATTACHMENTS : "attaches (request_id)"

    USERS {
        bigserial id PK
        varchar full_name
        varchar email UK
        varchar password_hash
        varchar phone
        text address
        varchar role
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    BRANDS {
        bigserial id PK
        varchar name UK
        text description
        bigint version
        timestamptz created_at
    }

    DEVICE_CATEGORIES {
        bigserial id PK
        varchar name UK
        text description
        int default_warranty_months
        text warranty_policy_note
        bigint version
        timestamptz created_at
    }

    CUSTOMER_DEVICES {
        bigserial id PK
        bigint customer_id FK
        bigint brand_id FK
        bigint category_id FK
        varchar device_name
        varchar model
        varchar serial_number UK
        date purchase_date
        date warranty_end_date
        bigint version
        timestamptz created_at
    }

    REPAIR_REQUESTS {
        bigserial id PK
        varchar request_code UK
        bigint customer_id FK
        bigint device_id FK
        bigint technician_id FK
        text issue_description
        varchar severity
        text inspection_result
        text root_cause
        varchar warranty_status
        numeric estimated_cost
        varchar quote_status
        varchar status
        timestamptz created_at
        timestamptz completed_at
        timestamptz updated_at
    }

    REPAIR_STATUS_LOGS {
        bigserial id PK
        bigint request_id FK
        bigint updated_by FK
        varchar status
        text note
        timestamptz created_at
    }

    REPAIR_ATTACHMENTS {
        bigserial id PK
        bigint request_id FK
        varchar original_name
        varchar storage_key UK
        varchar content_type
        bigint size_bytes
        timestamptz created_at
    }

    REVOKED_TOKENS {
        varchar token_hash PK
        timestamptz expires_at
    }
```

### 3.2. Ràng buộc toàn vẹn & Chỉ mục hiệu năng (`database/schema.sql` & `data.sql`)
- **Ràng buộc `CHECK`:**
  - `users.role IN ('CUSTOMER', 'TECHNICIAN')`
  - `device_categories.default_warranty_months >= 0`
  - `customer_devices`: `chk_warranty_dates (warranty_end_date >= purchase_date)`
  - `repair_requests`: `severity IN ('LOW','MEDIUM','HIGH','CRITICAL')`, `warranty_status IN ('IN_WARRANTY','OUT_OF_WARRANTY')`, `estimated_cost >= 0`, `quote_status IN ('NOT_QUOTED','PENDING_APPROVAL','ACCEPTED','REJECTED')`, `status IN ('PENDING','QUOTED','IN_PROGRESS','COMPLETED','DELIVERED','CANCELLED')`.
- **Chỉ mục duy nhất chuẩn hóa & bán phần (Unique Indexes):**
  - `uq_device_open_request` trên `repair_requests(device_id) WHERE status IN ('PENDING','QUOTED','IN_PROGRESS','COMPLETED')` — đảm bảo mức CSDL không thể có 2 phiếu mở cho cùng 1 thiết bị.
  - `uq_users_email_normalized` trên `users(lower(trim(email)))`.
  - `uq_devices_serial_normalized` trên `customer_devices(upper(trim(serial_number)))`.
  - `uq_brands_name_normalized` trên `brands(lower(trim(name)))`.
  - `uq_categories_name_normalized` trên `device_categories(lower(trim(name)))`.
- **Chỉ mục tra cứu & thống kê:** `idx_devices_customer_id`, `idx_devices_category_id`, `idx_requests_status`, `idx_requests_created_at`, `idx_logs_request_id`, `idx_attachments_request_id`, `idx_revoked_tokens_expires_at`.
- **Sequence:** `repair_request_code_seq` cấp số thứ tự sinh mã phiếu, tự đồng bộ giá trị lớn nhất khi khởi động qua `data.sql`.

---

## 4. Sơ đồ Máy trạng thái & Sơ đồ Luồng Hệ thống

### 4.1. Sơ đồ Máy trạng thái Phiếu sửa chữa (State Machine)

```mermaid
stateDiagram-v2
    [*] --> PENDING : "CUSTOMER tao phieu (quoteStatus = NOT_QUOTED)"
    PENDING --> QUOTED : "TECHNICIAN lap bao gia (quoteStatus = PENDING_APPROVAL)"
    QUOTED --> IN_PROGRESS : "CUSTOMER chap nhan - ACCEPT (quoteStatus = ACCEPTED)"
    QUOTED --> CANCELLED : "CUSTOMER tu choi - REJECT (quoteStatus = REJECTED)"
    IN_PROGRESS --> COMPLETED : "TECHNICIAN hoan tat sua chua (set completed_at)"
    COMPLETED --> DELIVERED : "TECHNICIAN xac nhan ban giao (giu completed_at)"
    CANCELLED --> [*] : "Ket thuc - Khong tinh doanh thu"
    DELIVERED --> [*] : "Ket thuc - Hoan tat quy trinh"
```

### 4.2. Sơ đồ Luồng Nghiệp vụ Tổng thể (End-to-End Flow)

```mermaid
flowchart TD
    Start(["Bat dau"]) --> Auth{"Da co tai khoan?"}
    Auth -- "Chua" --> Reg["Khach dang ky (POST /api/auth/register)"]
    Reg --> Login["Dang nhap lay JWT (POST /api/auth/login)"]
    Auth -- "Roi" --> Login

    Login --> RoleCheck{"Vai tro nguoi dung"}

    RoleCheck -- "CUSTOMER" --> DevCheck{"Da dang ky thiet bi?"}
    DevCheck -- "Chua" --> AddDev["Dang ky thiet bi + Serial duy nhat (POST /api/devices)"]
    AddDev --> CreateReq
    DevCheck -- "Roi" --> CreateReq["Chon thiet bi ranh, mo ta loi + dinh kem anh/video"]
    CreateReq --> PendingState["Phieu o trang thai PENDING"]

    RoleCheck -- "TECHNICIAN" --> TechWork{"Tac vu KTV"}
    TechWork -- "Danh muc" --> Catalog["Quan tri Hang & Loai thiet bi (CO @Version)"]
    TechWork -- "Thong ke" --> Stats["Xem KPI & Bieu do 12 thang"]
    TechWork -- "Xu ly phieu" --> Inspect["Tra cuu & mo phieu PENDING"]

    PendingState --> Inspect
    Inspect --> WarrantyCheck{"Kiem tra han bao hanh & loi"}
    WarrantyCheck --> SubmitQuote["Lap bao gia (PUT /quote) -> QUOTED"]
    SubmitQuote --> CustDecision{"Khach phan hoi bao gia"}

    CustDecision -- "REJECT" --> Cancelled["CANCELLED / REJECTED (Ket thuc)"]
    CustDecision -- "ACCEPT" --> InProgress["IN_PROGRESS / ACCEPTED"]
    InProgress --> RepairDone["KTV sua xong + ghi chu (PATCH /status) -> COMPLETED"]
    RepairDone --> Delivered["KTV ban giao may (PATCH /status) -> DELIVERED"]
    Delivered --> End(["Luu ho so & Tinh vao doanh thu thong ke"])
```

### 4.3. Sơ đồ Luồng Tải lên, Kiểm tra Định dạng & Rollback Tệp Đính kèm

```mermaid
flowchart LR
    Upload["Multipart: request JSON + files (toi da 5 tep)"] --> CountSize{"Kiem tra so luong <= 5, tong <= 50MB, khong rong"}
    CountSize -- "Vi pham" --> Err400["400 VALIDATION_ERROR + Rollback giao dich"]
    CountSize -- "Dat" --> Magic["Doc 512 byte dau kiem tra Magic Bytes (JPG/PNG/WebP/MP4/WebM)"]
    Magic -- "Sai chu ky/duoi" --> Err400
    Magic -- "Video MP4/WebM" --> VideoCheck["VideoContent.hasVideoData: kiem tra track video & du lieu frame"]
    VideoCheck -- "Khong co frame video" --> Err400
    Magic -- "Anh hop le" --> WriteDisk["Ghi tep vao UUID storage_key + Dang ky TransactionSynchronization"]
    VideoCheck -- "Video hop le" --> WriteDisk
    WriteDisk -- "Loi I/O" --> Cleanup["500 INTERNAL_ERROR + Rollback DB & Xoa tep rac"]
    WriteDisk -- "Commit OK" --> Saved["201 Created + Luu metadata bang repair_attachments"]
```

---

## 5. Sơ đồ Tuần tự (Sequence Diagrams)

### 5.1. SD-01: Đăng ký, Đăng nhập, Xác thực JWT & Đăng xuất Thu hồi Token

```mermaid
sequenceDiagram
    actor User as Nguoi dung
    participant FE as React SPA (AuthContext)
    participant Filter as JwtAuthenticationFilter
    participant AuthCtrl as AuthController
    participant AuthSvc as AuthService
    participant DB as PostgreSQL (users / revoked_tokens)

    User->>FE: Nhap thong tin dang ky
    FE->>AuthCtrl: POST /api/auth/register (fullName, email, password, phone)
    AuthCtrl->>AuthSvc: register(RegisterRequest)
    AuthSvc->>AuthSvc: Kiem tra password <= 72 UTF-8 bytes, trim+lowercase email
    AuthSvc->>DB: existsByEmailIgnoreCase(email)
    alt Email da ton tai
        DB-->>AuthSvc: true
        AuthSvc-->>FE: 409 EMAIL_EXISTS
    else Email hop le
        AuthSvc->>DB: INSERT users (role = CUSTOMER, BCrypt hash)
        AuthSvc-->>FE: 201 Created (accessToken JWT + UserResponse)
        FE->>FE: Luu techcare_token vao localStorage
    end

    User->>FE: Nhan Dang xuat
    FE->>AuthCtrl: POST /api/auth/logout (Bearer token)
    AuthCtrl->>Filter: Xac thuc JWT hop le & chua nam trong blacklist
    Filter->>AuthCtrl: Cho phep vao controller
    AuthCtrl->>AuthSvc: logout(token)
    AuthSvc->>DB: INSERT revoked_tokens(SHA-256(token), expiresAt) + xoa token het han
    AuthSvc-->>FE: 200 OK
    FE->>FE: Xoa localStorage & dieu huong /login

    Note over User,DB: Request sau do dung lai token cu
    User->>Filter: GET /api/users/me (Authorization: Bearer old_token)
    Filter->>DB: existsByTokenHashAndExpiresAtAfter(hash, now)
    DB-->>Filter: true
    Filter-->>User: 401 UNAUTHENTICATED
```

### 5.2. SD-02: Đăng ký & Cập nhật Thiết bị (Serial Uniqueness + Optimistic Locking)

```mermaid
sequenceDiagram
    actor Cust as Khach hang
    participant FE as CustomerDevicesPage
    participant Ctrl as CustomerDeviceController
    participant Svc as CustomerDeviceService
    participant DB as PostgreSQL (customer_devices)

    Cust->>FE: Dien form them thiet bi (tu dong goi y han BH theo Category)
    FE->>Ctrl: POST /api/devices (Bearer token)
    Ctrl->>Svc: createDevice(customerId, request)
    Svc->>Svc: Kiem tra purchaseDate <= today & warrantyEndDate >= purchaseDate
    Svc->>Svc: Chuan hoa serial = trim().toUpperCase()
    Svc->>DB: existsBySerialNumberIgnoreCase(serial)
    alt Serial da ton tai
        DB-->>Svc: true
        Svc-->>FE: 409 SERIAL_EXISTS
    else Serial hop le
        Svc->>DB: INSERT customer_devices (version = 0)
        DB-->>Svc: CustomerDevice
        Svc-->>FE: 201 Created (CustomerDeviceResponse)
    end

    Note over Cust,DB: Cap nhat thiet bi voi kiem soat phien ban @Version
    Cust->>FE: Mo form sua thiet bi (expectedVersion = 0) va bam Luu
    FE->>Ctrl: PUT /api/devices/{id} (payload + expectedVersion)
    Ctrl->>Svc: updateDevice(customerId, id, request)
    Svc->>DB: SELECT ... FOR UPDATE (findLockedById)
    Svc->>Svc: Kiem tra device.customer.id == customerId (403 neu sai)
    Svc->>DB: existsByDeviceId in repair_requests
    alt Da co phieu sua chua
        Svc-->>FE: 409 DEVICE_HAS_HISTORY
    else expectedVersion != device.version
        Svc-->>FE: 409 DEVICE_CHANGED
    else Hop le
        Svc->>DB: UPDATE customer_devices (Hibernate tang version len 1)
        Svc-->>FE: 200 OK
    end
```

### 5.3. SD-03: Tạo Phiếu Sửa chữa kèm Đính kèm Ảnh/Video (Multipart + Rollback)

```mermaid
sequenceDiagram
    actor Cust as Khach hang
    participant FE as CustomerRequestsPage
    participant Ctrl as RepairRequestController
    participant ReqSvc as RepairRequestService
    participant AttSvc as RepairAttachmentService
    participant DB as PostgreSQL
    participant Disk as Local Storage

    Cust->>FE: Chon thiet bi, mo ta loi, chon toi da 5 anh/video
    FE->>FE: validateAttachments() (duoi tep, 5MB anh / 20MB video, tong <= 50MB)
    FE->>Ctrl: POST /api/repair-requests (multipart: request JSON + files)
    Ctrl->>ReqSvc: createRequest(customerId, dto, files)
    ReqSvc->>DB: findLockedById(deviceId) [PESSIMISTIC_WRITE]
    ReqSvc->>ReqSvc: Kiem tra quyen so huu device (403 neu sai)
    ReqSvc->>DB: existsByDeviceIdAndStatusIn(PENDING, QUOTED, IN_PROGRESS, COMPLETED)
    alt Thiet bi dang co phieu mo
        ReqSvc-->>FE: 409 OPEN_REQUEST_EXISTS
        FE->>FE: Tai lai danh sach thiet bi & bo chon thiet bi cu
    else Thiet bi san sang
        ReqSvc->>DB: nextval('repair_request_code_seq') -> sinh REQ-YYYYMM-NNNN
        ReqSvc->>DB: INSERT repair_requests (status=PENDING, quote_status=NOT_QUOTED)
        ReqSvc->>DB: INSERT repair_status_logs (PENDING)
        ReqSvc->>AttSvc: save(savedRequest, files) [MANDATORY TX]
        AttSvc->>AttSvc: Kiem tra magic bytes & VideoContent.hasVideoData()
        alt Tep gia mao / hong
            AttSvc-->>ReqSvc: BusinessException (400)
            ReqSvc-->>DB: Rollback toan bo giao dich (khong sinh phieu mo coi)
            ReqSvc-->>FE: 400 VALIDATION_ERROR
        else Tep hop le
            AttSvc->>Disk: Luu tep theo UUID storage_key
            AttSvc->>DB: INSERT repair_attachments
            ReqSvc-->>FE: 201 Created (RepairRequestResponse)
        end
    end
```

### 5.4. SD-04: Kỹ thuật viên Lập Báo giá & Khách hàng Phản hồi (`ACCEPT` / `REJECT`)

```mermaid
sequenceDiagram
    actor Tech as Ky thuat vien
    actor Cust as Khach hang
    participant Ctrl as RepairRequestController
    participant Svc as RepairRequestService
    participant DB as PostgreSQL

    Tech->>Ctrl: PUT /api/repair-requests/{id}/quote
    Ctrl->>Svc: submitQuote(id, techId, dto)
    Svc->>DB: findLockedById(id) [PESSIMISTIC_WRITE]
    alt Phieu da QUOTED truoc do
        Svc-->>Tech: 409 CONCURRENT_UPDATE
    else Phieu khac PENDING
        Svc-->>Tech: 400 INVALID_STATE
    else Het han BH nhung chon IN_WARRANTY (BR-11)
        Svc-->>Tech: 400 VALIDATION_ERROR
    else Hop le
        Svc->>DB: UPDATE repair_requests (status=QUOTED, quoteStatus=PENDING_APPROVAL, technician, estimatedCost)
        Svc->>DB: INSERT repair_status_logs (QUOTED)
        Svc-->>Tech: 200 OK
    end

    Cust->>Ctrl: PATCH /api/repair-requests/{id}/quote-response (action: ACCEPT | REJECT)
    Ctrl->>Svc: respondToQuote(id, customerId, dto)
    Svc->>DB: findLockedById(id) [PESSIMISTIC_WRITE]
    Svc->>Svc: Kiem tra owner (403) & status == QUOTED (400)
    alt action == ACCEPT
        Svc->>DB: UPDATE status=IN_PROGRESS, quoteStatus=ACCEPTED
        Svc->>DB: INSERT repair_status_logs (IN_PROGRESS, actor=Customer)
    else action == REJECT
        Svc->>DB: UPDATE status=CANCELLED, quoteStatus=REJECTED
        Svc->>DB: INSERT repair_status_logs (CANCELLED, actor=Customer)
    end
    Svc-->>Cust: 200 OK (RepairRequestResponse + statusLogs)
```

### 5.5. SD-05: Cập nhật Tiến độ, Bàn giao & Thống kê Dashboard

```mermaid
sequenceDiagram
    actor Tech as Ky thuat vien
    participant ReqCtrl as RepairRequestController
    participant ReqSvc as RepairRequestService
    participant StatCtrl as StatisticsController
    participant StatSvc as StatisticsService
    participant DB as PostgreSQL

    Tech->>ReqCtrl: PATCH /api/repair-requests/{id}/status (COMPLETED, note)
    ReqCtrl->>ReqSvc: updateProgressStatus(id, techId, dto)
    ReqSvc->>DB: findLockedById(id)
    ReqSvc->>ReqSvc: Validate IN_PROGRESS -> COMPLETED
    ReqSvc->>DB: UPDATE status=COMPLETED, completed_at=NOW(Asia/Ho_Chi_Minh)
    ReqSvc->>DB: INSERT repair_status_logs (COMPLETED)
    ReqSvc-->>Tech: 200 OK

    Tech->>ReqCtrl: PATCH /api/repair-requests/{id}/status (DELIVERED, note)
    ReqCtrl->>ReqSvc: updateProgressStatus(id, techId, dto)
    ReqSvc->>DB: findLockedById(id)
    ReqSvc->>ReqSvc: Validate COMPLETED -> DELIVERED (giu nguyen completed_at)
    ReqSvc->>DB: UPDATE status=DELIVERED
    ReqSvc->>DB: INSERT repair_status_logs (DELIVERED)
    ReqSvc-->>Tech: 200 OK

    Tech->>StatCtrl: GET /api/statistics/overview & /monthly?year=2026
    StatCtrl->>StatSvc: getOverview() / getMonthly(year)
    StatSvc->>DB: Native SQL (COMPLETED+DELIVERED, AVG completed_at-created_at, SUM estimated_cost WHERE quote_status='ACCEPTED', AT TIME ZONE 'Asia/Ho_Chi_Minh')
    DB-->>StatSvc: Tong hop KPI + 12 thang (T1..T12)
    StatSvc-->>Tech: 200 OK
```

### 5.6. SD-06: Phòng chống IDOR & Xử lý lỗi tập trung

```mermaid
sequenceDiagram
    actor Attacker as Khach hang B (khach2)
    participant FE as Axios Interceptor
    participant Ctrl as Controller (@PreAuthorize)
    participant Svc as Service (Ownership Check)
    participant Handler as GlobalExceptionHandler

    Attacker->>FE: Yeu cau GET /api/repair-requests/{id_cua_khach1}
    FE->>Ctrl: Gui kem JWT cua khach2
    Ctrl->>Svc: getDetail(id, currentUser=khach2)
    Svc->>Svc: Phat hien role == CUSTOMER && request.customer.id != khach2.id
    Svc-->>Handler: throw AccessDeniedException
    Handler-->>FE: 403 Forbidden (ApiErrorResponse: error="FORBIDDEN", message="...")
    FE-->>Attacker: Hien thi thong bao loi nguyen van tu backend

    Note over Attacker,Handler: Truong hop truy cap endpoint chi danh cho KTV
    Attacker->>FE: GET /api/statistics/overview
    FE->>Ctrl: @PreAuthorize("hasRole('TECHNICIAN')") tu choi
    Ctrl-->>Handler: AccessDeniedException (403)
    Handler-->>FE: 403 FORBIDDEN
```

---

## 6. Đặc tả REST API & Mã lỗi Chuẩn hóa

### 6.1. Bảng Endpoints Đầy đủ

| Nhóm | Method | Endpoint | Phân quyền | Mô tả |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Public | Đăng ký tài khoản (`Role.CUSTOMER` cố định) |
| **Auth** | `POST` | `/api/auth/login` | Public | Đăng nhập, trả `AuthResponse` (JWT + `UserResponse`) |
| **Auth** | `POST` | `/api/auth/logout` | Authenticated | Thu hồi JWT hiện tại vào `revoked_tokens` |
| **Users** | `GET` | `/api/users/me` | Authenticated | Lấy hồ sơ cá nhân hiện tại |
| **Users** | `PUT` | `/api/users/me` | Authenticated | Cập nhật hồ sơ (kiểm tra `expectedUpdatedAt`) |
| **Brands** | `GET` | `/api/brands` | Authenticated | Danh sách hãng sản xuất (sắp xếp theo tên) |
| **Brands** | `POST` | `/api/brands` | `TECHNICIAN` | Thêm hãng mới |
| **Brands** | `PUT` | `/api/brands/{id}` | `TECHNICIAN` | Sửa hãng (kiểm tra `expectedVersion`) |
| **Brands** | `DELETE` | `/api/brands/{id}` | `TECHNICIAN` | Xóa hãng (chặn `409` nếu đang có thiết bị) |
| **Categories** | `GET` | `/api/categories` | Authenticated | Danh sách loại thiết bị |
| **Categories** | `POST` | `/api/categories` | `TECHNICIAN` | Thêm loại thiết bị mới |
| **Categories** | `PUT` | `/api/categories/{id}` | `TECHNICIAN` | Sửa loại thiết bị (kiểm tra `expectedVersion`) |
| **Categories** | `DELETE` | `/api/categories/{id}` | `TECHNICIAN` | Xóa loại thiết bị (chặn `409` nếu đang có thiết bị) |
| **Devices** | `GET` | `/api/devices/my` | `CUSTOMER` | Danh sách thiết bị của tôi + `hasRequests`, `openRequestCode` |
| **Devices** | `POST` | `/api/devices` | `CUSTOMER` | Đăng ký thiết bị mới (Serial duy nhất toàn hệ thống) |
| **Devices** | `PUT` | `/api/devices/{id}` | `CUSTOMER` | Sửa thiết bị sở hữu (chặn nếu đã có phiếu hoặc sai `expectedVersion`) |
| **Devices** | `DELETE` | `/api/devices/{id}` | `CUSTOMER` | Xóa thiết bị sở hữu (chặn nếu đã có lịch sử) |
| **Devices** | `GET` | `/api/devices` | `TECHNICIAN` | Tra cứu toàn bộ thiết bị (`serialNumber`, `customerId`, `categoryId`) |
| **Requests** | `POST` | `/api/repair-requests` | `CUSTOMER` | Tạo phiếu sửa chữa (`application/json` hoặc `multipart/form-data`) |
| **Requests** | `GET` | `/api/repair-requests/my` | `CUSTOMER` | Lịch sử phiếu của tôi (lọc optional `status`) |
| **Requests** | `GET` | `/api/repair-requests` | `TECHNICIAN` | Tra cứu đa điều kiện (`code`, `customerName`, `categoryId`, `status`, `page`, `size`) |
| **Requests** | `GET` | `/api/repair-requests/{id}` | Authenticated | Chi tiết phiếu + `statusLogs` (chống IDOR) |
| **Attachments** | `GET` | `/api/repair-requests/{id}/attachments` | Owner / `TECHNICIAN` | Danh sách metadata tệp đính kèm |
| **Attachments** | `GET` | `/api/repair-requests/{id}/attachments/{attachmentId}/content` | Owner / `TECHNICIAN` | Tải luồng nhị phân ảnh/video (`X-Content-Type-Options: nosniff`) |
| **Workflow** | `PUT` | `/api/repair-requests/{id}/quote` | `TECHNICIAN` | Lập báo giá (`PENDING` → `QUOTED`) |
| **Workflow** | `PATCH` | `/api/repair-requests/{id}/quote-response` | `CUSTOMER` Owner | Duyệt báo giá (`ACCEPT` → `IN_PROGRESS`, `REJECT` → `CANCELLED`) |
| **Workflow** | `PATCH` | `/api/repair-requests/{id}/status` | `TECHNICIAN` | Cập nhật tiến độ (`IN_PROGRESS → COMPLETED → DELIVERED`) |
| **Statistics** | `GET` | `/api/statistics/overview` | `TECHNICIAN` | KPI tổng quan toàn hệ thống |
| **Statistics** | `GET` | `/api/statistics/monthly` | `TECHNICIAN` | Thống kê 12 tháng theo `year` (2000–2100) |

### 6.2. Cấu trúc Phản hồi Lỗi Chuẩn hóa (`ApiErrorResponse`)
Mọi lỗi nghiệp vụ/hệ thống được chuyển qua `GlobalExceptionHandler` về JSON thống nhất:

```json
{
  "timestamp": "2026-12-05T15:29:50.123+07:00",
  "status": 409,
  "error": "SERIAL_EXISTS",
  "message": "Số serial 'SN-E2E-...' đã được đăng ký cho một thiết bị khác trong hệ thống.",
  "fieldErrors": {}
}
```

| HTTP | Mã lỗi (`error`) | Ý nghĩa |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR`, `UNKNOWN_FIELD`, `INVALID_STATE` | Sai dữ liệu đầu vào, gửi trường lạ (`role`), hoặc chuyển sai thứ tự State Machine. |
| `401` | `UNAUTHENTICATED`, `INVALID_CREDENTIALS` | Thiếu/hết hạn/thu hồi JWT hoặc sai email/mật khẩu. |
| `403` | `FORBIDDEN` | Vi phạm phân quyền RBAC hoặc truy cập tài nguyên của khách hàng khác (IDOR). |
| `404` | `NOT_FOUND` | Không tìm thấy bản ghi hoặc endpoint. |
| `405` | `METHOD_NOT_ALLOWED` | Sai phương thức HTTP. |
| `409` | `EMAIL_EXISTS`, `SERIAL_EXISTS`, `NAME_EXISTS`, `OPEN_REQUEST_EXISTS`, `DEVICE_HAS_HISTORY`, `RESOURCE_IN_USE`, `PROFILE_CHANGED`, `CATALOG_CHANGED`, `DEVICE_CHANGED`, `CONCURRENT_UPDATE` | Trùng khóa duy nhất, tài nguyên đang được tham chiếu, hoặc xung đột cập nhật đồng thời. |
| `413` | `PAYLOAD_TOO_LARGE` | Vượt quá giới hạn kích thước upload (`20MB`/tệp, `51MB`/request). |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | Gửi sai `Content-Type`. |
| `500` | `INTERNAL_ERROR` | Lỗi không mong đợi ở máy chủ (được log đầy đủ phía server, không lộ stacktrace cho client). |

---

## 7. Báo cáo Kết quả Kiểm thử Luồng Chức năng Thực tế

**Môi trường kiểm thử thực tế ngày 05/12/2026:**
- Cơ sở dữ liệu cô lập PostgreSQL 16 (`warranty_e2e_20261205_152842` trong container `warranty_postgres`).
- Back-end Spring Boot 3.3.5 chạy trên cổng `8081` với dữ liệu seed chuẩn (3 user, 4 brand, 3 category, 4 device, 5 repair requests).
- Front-end Vite 5.4.21 chạy trên cổng `5173` proxy `/api` → `http://localhost:8081`.

### 7.1. Kết quả kiểm thử lần lượt các luồng End-to-End (**15/15 PASS**)

| Luồng | Kịch bản kiểm thử thực tế | Kết quả quan sát thực tế | Trạng thái |
| :--- | :--- | :--- | :--- |
| **Flow 1 — Auth & RBAC** | Đăng ký hợp lệ, chặn chèn `role=TECHNICIAN`, trùng email hoa/thường+space, mật khẩu > 72 byte | `201 Created` (`CUSTOMER`, không có `passwordHash`), `400 UNKNOWN_FIELD`, `409 EMAIL_EXISTS`, `400 VALIDATION_ERROR` | **PASS** |
| **Flow 1 — Auth & Blacklist** | Đăng nhập 3 tài khoản seed, sai mật khẩu, đăng xuất & dùng lại token cũ | `tech=200`, `khach1=200`, `khach2=200`, sai pass `401`, logout `200`, tái sử dụng token `401` | **PASS** |
| **Flow 1 — RBAC** | `CUSTOMER` gọi API thống kê, tra cứu tất cả thiết bị, tạo hãng | Đều bị chặn `403 FORBIDDEN` | **PASS** |
| **Flow 2 — Profile** | Xem & cập nhật hồ sơ với `expectedUpdatedAt` hợp lệ và cũ | Hợp lệ `200`, gửi lại mốc cũ bị chặn `409 PROFILE_CHANGED` | **PASS** |
| **Flow 3 — Brand CRUD** | Tạo hãng, trùng tên hoa/thường+space, cập nhật đúng/sai `expectedVersion`, xóa hãng đang dùng & hãng trống | Tạo `201`, trùng `409`, sửa `200`, phiên bản cũ `409`, đang dùng `409`, xóa trống `200` | **PASS** |
| **Flow 3 — Category CRUD** | Tạo loại thiết bị, cập nhật đúng/sai `expectedVersion`, xóa loại đang dùng & loại trống | Tạo `201`, sửa `200`, phiên bản cũ `409`, đang dùng `409`, xóa trống `200` | **PASS** |
| **Flow 4 — Devices & IDOR** | Tạo thiết bị (chuẩn hóa Serial chữ hoa), trùng Serial, ngày BH < ngày mua, ngày mua tương lai, `@Version`, IDOR `khach2`, tìm literal `%`, xóa thiết bị có/không lịch sử | Tạo `201`, trùng `409`, sai ngày `400`, tương lai `400`, sửa `200`, phiên bản cũ `409`, IDOR `403/403`, tìm serial `1`, `%` trả `0`, xóa có lịch sử `409`, xóa máy trống `200` | **PASS** |
| **Flow 5A — Lifecycle & Multipart** | Tạo phiếu kèm ảnh PNG 1x1 (`REQ-202612-0006`), chặn phiếu mở thứ 2, chặn ảnh PNG giả mạo (rollback sạch không tạo phiếu), xem & tải đính kèm (IDOR `403`), chặn nhảy cóc trạng thái, báo giá `350000.50`, chặn báo giá trùng, `ACCEPT → IN_PROGRESS → COMPLETED → DELIVERED` | Tạo `201`, trùng phiếu mở `409`, ảnh giả `400` + xóa được máy sạch (`200`), tệp đính kèm `200` (IDOR `403`), nhảy trạng thái `400`, báo giá `200` (kép `409`), `logs.Count = 5` | **PASS** |
| **Flow 5B — BR-11 & Reject** | Thiết bị hết hạn BH: tạo phiếu, thử chọn `IN_WARRANTY`, chuyển sang `OUT_OF_WARRANTY` (`777000`), khách chọn `REJECT` | `IN_WARRANTY` bị chặn `400`, báo giá hợp lệ `200`, từ chối `200` → `CANCELLED / REJECTED` | **PASS** |
| **Flow 6 — Search & Stats** | Tìm theo mã không phân biệt hoa/thường, kết hợp tên+trạng thái, literal `%`, kiểm tra chênh lệch KPI sau Flow 5A+5B, thống kê 12 tháng & chặn năm `1999` | Tìm mã `1`, `%` trả `0`, `totalRequests +2`, `completedRequests +1`, `totalAcceptedCost +350000.50` (không cộng `777000` bị từ chối), 12 tháng `200`, năm `1999` → `400` | **PASS** |
| **Flow 7 — Frontend Proxy** | Tải trang SPA tại `http://localhost:5173` và đăng nhập qua Vite proxy `/api/auth/login` | `GET /` trả `200`, `POST /api/auth/login` qua proxy trả `200` | **PASS** |

### 7.2. Kết quả Build & Unit Tests Tự động

| Bộ kiểm thử | Lệnh chạy | Kết quả |
| :--- | :--- | :--- |
| **Backend Unit Tests** | `.\mvnw.cmd test` (`RepairAttachmentServiceTest`) | **11/11 PASS** (`0` failures, `0` errors) |
| **Frontend Unit Tests** | `node --test src/utils/dates.test.js` | **5/5 PASS** (cuối tháng, năm nhuận, 0 tháng, biên nửa đêm VN) |
| **Frontend Production Build** | `npm.cmd run build` (`vite build`) | **Thành công** (`2267` modules, `0` lỗi CSS/JS) |
