# AGENTS.md — AI Collaborator & Codebase Instructions

> Tài liệu này cung cấp ngữ cảnh đầy đủ cho các AI Coding Agent (Claude Code, Cursor, GitHub Copilot, Codex...) khi đọc hiểu, sửa lỗi hoặc mở rộng nhanh dự án **Đề 16: Website Quản lý Bảo hành và Sửa chữa Thiết bị Điện tử (TechCare)**, đặc biệt trong bài thi thực hành mở rộng **20 phút tại phòng thi**.

---

## 1. Project Snapshot

- **Domain:** Electronic Device Warranty & Repair Management System (Đề 16).
- **Architecture:** Monorepo full-stack 3-tier:
  - `backend/` — **Java 17 + Spring Boot 3.3.5 + Spring Security (JWT) + Spring Data JPA + PostgreSQL 16**.
  - `frontend/` — **React 18 + Vite 5 + Tailwind CSS 3 + React Router 6 + Axios + React Hook Form + Recharts + Lucide React**.
  - `database/` — PostgreSQL DDL (`schema.sql`) and seed reference (`seed_data.sql`).
  - `postman/` — Ready-to-import Postman test collection.
- **Default Ports:**
  - PostgreSQL: `5432` (`warranty_db` / `warranty_user` / `warranty_password`)
  - Backend REST API: `http://localhost:8080` (Swagger: `http://localhost:8080/swagger-ui.html`)
  - Frontend SPA: `http://localhost:5173` (proxies `/api` → `http://localhost:8080`)

---

## 2. Repository Map

```text
warranty-repair-system/
├── AGENTS.md                          # File này — hướng dẫn cho AI Agent
├── ARCHITECTURE.md                   # Đặc tả kiến trúc, bảo mật, CSDL, State Machine, API
├── README.md                         # Hướng dẫn cài đặt và chạy nhanh
├── docker-compose.yml                # Khởi chạy PostgreSQL 16
├── database/                         # schema.sql & seed_data.sql
├── postman/                          # Postman Collection kiểm thử toàn bộ API
├── backend/src/main/java/com/warranty/system/
│   ├── config/                       # SecurityConfig, CorsConfig, OpenApiConfig, DataInitializer
│   ├── security/                     # JwtTokenProvider, JwtAuthenticationFilter, TokenBlacklistService
│   ├── entity/                       # User, Brand, DeviceCategory, CustomerDevice, RepairRequest, RepairStatusLog + enums/
│   ├── repository/                   # JPA Repositories + native PostgreSQL stats queries + Specifications
│   ├── dto/                          # request/ (@Valid) & response/ (immutable response contracts)
│   ├── mapper/DtoMapper.java         # Explicit Entity -> DTO mapping (zero annotation-processor surprises)
│   ├── exception/                    # GlobalExceptionHandler (@RestControllerAdvice) + custom exceptions
│   ├── service/                      # Business rules, State Machine, IDOR ownership checks
│   └── controller/                   # Thin REST controllers with @PreAuthorize
└── frontend/src/
    ├── api/                          # axiosClient.js (JWT + 401/error handling), endpoints.js
    ├── context/                      # AuthContext.jsx, ToastContext.jsx
    ├── utils/format.js               # formatVND, formatDate, STATUS_META, SEVERITY_META
    ├── components/                   # AppLayout, ProtectedRoute, StatusBadge, RepairTimeline
    └── pages/
        ├── auth/                     # LoginPage, RegisterPage
        ├── shared/                   # ProfilePage, ForbiddenPage
        ├── customer/                 # CustomerDevicesPage, CustomerRequestsPage, CustomerRequestDetailPage
        └── tech/                     # TechDashboardPage, TechRequestsPage, TechRequestDetailPage, TechCategoriesPage
```

---

## 3. Non-Negotiable Business & Security Invariants

AI Agents **MUST NEVER** violate these rules when editing or extending the codebase:

1. **Role Safety on Registration:** `POST /api/auth/register` MUST ALWAYS hardcode `Role.CUSTOMER`. Never bind `role` from `RegisterRequest`.
2. **Password Hashing:** Always hash passwords with `PasswordEncoder` (`BCryptPasswordEncoder`). Never expose `passwordHash` in any DTO or API response.
3. **Token Revocation on Logout:** `POST /api/auth/logout` MUST blacklist the active JWT in `TokenBlacklistService`. `JwtAuthenticationFilter` MUST reject blacklisted tokens with `401 Unauthorized`.
4. **IDOR Ownership Protection:**
   - A `CUSTOMER` may ONLY read/update/delete their own `CustomerDevice` (`device.customer.id == currentUser.id`).
   - A `CUSTOMER` may ONLY create a `RepairRequest` for their own device.
   - A `CUSTOMER` may ONLY view or respond to quotes for their own `RepairRequest`.
   - Violating ownership MUST throw `AccessDeniedException` (`403 Forbidden`).
5. **Serial Number Uniqueness:** `customer_devices.serial_number` MUST be globally unique (normalized uppercase & trimmed in `CustomerDeviceService` + `UNIQUE` constraint in PostgreSQL). Duplicates MUST return `409 Conflict`.
6. **Warranty Date Validity:** `warrantyEndDate >= purchaseDate` MUST be validated in both React and `CustomerDeviceService` (`400 Bad Request`).
7. **Strict State Machine & Audit Trail:**
   - Allowed transitions ONLY:
     - `PENDING` → `QUOTED` (`TECHNICIAN` via `PUT /api/repair-requests/{id}/quote`)
     - `QUOTED` → `IN_PROGRESS` (`CUSTOMER` owner via `PATCH .../quote-response` with `ACCEPT`)
     - `QUOTED` → `CANCELLED` (`CUSTOMER` owner via `PATCH .../quote-response` with `REJECT`)
     - `IN_PROGRESS` → `COMPLETED` (`TECHNICIAN` via `PATCH .../status`, MUST set `completedAt = LocalDateTime.now()`)
     - `COMPLETED` → `DELIVERED` (`TECHNICIAN` via `PATCH .../status`)
   - Every transition MUST insert a row into `repair_status_logs` with `updatedBy`, `status`, `note`, `createdAt`.
8. **Statistics Accuracy:**
   - `completedRequests` counts `status IN ('COMPLETED', 'DELIVERED')`.
   - `avgProcessingHours` computes average hours from `created_at` to `completed_at` for rows where `completed_at IS NOT NULL`.
   - `totalAcceptedCost` sums `estimated_cost` ONLY where `quote_status = 'ACCEPTED'` (never include rejected or unquoted requests).
9. **Consistent Error Format:** Never swallow exceptions or return raw strings. Throw `BusinessException` (400), `DuplicateResourceException` (409), `ResourceNotFoundException` (404), or `AccessDeniedException` (403) so `GlobalExceptionHandler` returns `ApiErrorResponse` JSON (`{ timestamp, status, error, message, fieldErrors }`).

---

## 4. UI / Frontend Design System Rules

Frontend UI changes MUST follow `frontend/AGENTS.md`, the authoritative locked design tokens and UX rules supplied by the project owner. Reuse shared components and preserve the business/security invariants above.

---

## 5. Build, Run & Verification Commands

```bash
# 1. Start PostgreSQL
docker compose up -d

# 2. Run Backend (auto-creates/updates tables & seeds demo data via DataInitializer)
cd backend
mvn spring-boot:run

# 3. Run Frontend
cd frontend
npm install
npm run dev
```

Demo credentials seeded automatically on empty DB (`DataInitializer.java`):
- **Technician:** `tech@techcare.vn` / `123456`
- **Customer 1:** `khach1@gmail.com` / `123456`
- **Customer 2:** `khach2@gmail.com` / `123456`

---

## 6. 20-Minute Exam Extension Playbook (For AI & Developers)

When adding a new feature under exam time pressure, follow this exact checklist to keep Backend + Frontend + DB synchronized:

### Pattern A — Add a new filter to `GET /api/repair-requests` (e.g., `severity`, `fromDate`, `toDate`, `brandId`)
1. `RepairRequestController.searchAll`: add `@RequestParam(required = false)`.
2. `RepairRequestService.searchRequests`: add a `Predicate` inside the `Specification` lambda.
3. `frontend/src/pages/tech/TechRequestsPage.jsx`: add input/select to `filters` state and pass in `cleanParams`.

### Pattern B — Add a new field/feature on `RepairRequest` (e.g., customer rating 1–5 after `DELIVERED`, or cancel while `PENDING`)
1. `entity/RepairRequest.java` (and `database/schema.sql` for docs): add column(s). Hibernate `ddl-auto: update` auto-migrates PostgreSQL on restart.
2. `dto/request/...` + `dto/response/RepairRequestResponse.java` + `mapper/DtoMapper.java`.
3. `service/RepairRequestService.java`: enforce role + ownership + status guard, append `RepairStatusLog`.
4. `controller/RepairRequestController.java`: expose endpoint with `@PreAuthorize`.
5. `frontend/src/api/endpoints.js` + `CustomerRequestDetailPage.jsx` or `TechRequestDetailPage.jsx`.

### Pattern C — Add a new Statistics metric / chart (e.g., requests by Brand or Category)
1. `repository/RepairRequestRepository.java`: add a native PostgreSQL `GROUP BY` query.
2. `dto/response/...` + `service/StatisticsService.java` + `controller/StatisticsController.java`.
3. `frontend/src/api/endpoints.js` + `TechDashboardPage.jsx` (render using Recharts `BarChart` / `PieChart`).
