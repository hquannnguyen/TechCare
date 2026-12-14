# Lộ trình ôn thi vấn đáp TechCare (thi ngày 17/12)

Hình thức thi gồm hai phần: (1) live code thêm 1–2 chức năng, được dùng AI; (2) thầy hỏi từng người về project và bản chất cách làm.
Muốn đạt 9–10 thì phải làm được ba việc:

1. **Live code xong, chạy được và demo được** trong thời gian thầy cho.
2. **Tự giải thích được từng dòng AI viết ra**: vì sao sửa file này, dữ liệu đi qua đâu.
3. **Trả lời vấn đáp bằng tên thật trong code** (class, hàm, endpoint), không trả lời chung chung.

Lộ trình dưới đây dành cho 3 ngày còn lại. Mỗi phần đều có việc phải làm và tiêu chí để tự kiểm tra là đã đạt hay chưa.

---

## Ngày 1 (14–15/12): Hiểu hệ thống chạy như thế nào

### 1.1. Chạy được project bằng tay (khoảng 30 phút)

```powershell
docker compose up -d
```
```powershell
cd backend; mvn spring-boot:run
```
```powershell
cd frontend; npm install; npm run dev
```

- Trên máy này, cổng 8080 bị `AgentService.exe` chiếm nên backend chạy ở **8081**, còn Vite chuyển tiếp API qua biến `API_PROXY_TARGET`. Phải biết cách đổi cổng, vì ở phòng thi rất dễ gặp lỗi này.
- Tài khoản mẫu: `tech@techcare.vn`, `khach1@gmail.com`, `khach2@gmail.com`, mật khẩu đều là `123456`. Dữ liệu này do `DataInitializer.java` tạo khi DB còn trống.
- Swagger: `http://localhost:<cổng>/swagger-ui.html`.

✅ Đạt khi: tự chạy lại từ đầu được mà không cần hỏi ai.

### 1.2. Thuộc "bản đồ 3 tầng" (khoảng 1 giờ)

```text
React (frontend/src)                         Spring Boot (backend/.../system)                    PostgreSQL
pages/*.jsx  → api/endpoints.js → axiosClient ─HTTP─► controller → service → repository ─SQL─► bảng
   (UI, form)     (danh sách API)  (gắn JWT)          (@PreAuthorize) (nghiệp vụ)  (JPA)
                                                      dto ⇄ mapper/DtoMapper ⇄ entity
                                                      exception/GlobalExceptionHandler → JSON lỗi
```

Phải nói được mỗi tầng làm gì, và vì sao **controller mỏng, nghiệp vụ nằm ở service**.

### 1.3. Lần theo 5 luồng cốt lõi (phần quan trọng nhất, khoảng 3 giờ)

Với mỗi luồng, mở đúng các file sau và đọc theo thứ tự request đi qua. Đọc xong thì **tự nói lại thành tiếng trong 1 phút**.

| # | Luồng | Đọc theo thứ tự |
|---|---|---|
| 1 | **Đăng nhập (JWT)** | `LoginPage.jsx` → `AuthContext.jsx` (`login`) → `AuthController` `POST /api/auth/login` → `AuthService` (so khớp mật khẩu BCrypt) → `JwtTokenProvider` (tạo token) → token được lưu ở `localStorage` → `axiosClient.js` tự gắn `Authorization: Bearer …` vào mọi request sau → `JwtAuthenticationFilter` đọc token và đặt user vào `SecurityContext` |
| 2 | **Đăng xuất** | `AuthController` `POST /logout` → `TokenBlacklistService.blacklist` lưu **mã băm SHA-256** của token vào bảng `revoked_tokens` → `JwtAuthenticationFilter` gặp token nằm trong danh sách đen thì trả 401 |
| 3 | **Khách gửi yêu cầu sửa chữa** | `CustomerRequestsPage.jsx` → `repairApi.create` → `RepairRequestController` `POST /api/repair-requests` (`@PreAuthorize("hasRole('CUSTOMER')")`) → `RepairRequestService.createRequest` (kiểm tra thiết bị thuộc đúng khách, chặn nếu thiết bị đang có phiếu chưa xong, tạo mã `REQ-yyyyMM-xxxx`, ghi log trạng thái `PENDING`) |
| 4 | **Vòng đời phiếu (máy trạng thái)** | `submitQuote` (PENDING→QUOTED, do kỹ thuật viên) → `respondToQuote` (QUOTED→IN_PROGRESS hoặc CANCELLED, do khách chủ phiếu) → `updateProgressStatus` (IN_PROGRESS→COMPLETED, ghi `completedAt`; COMPLETED→DELIVERED). **Mỗi bước đều gọi `appendLog`** để ghi `repair_status_logs` |
| 5 | **Thống kê** | `TechDashboardPage.jsx` → `StatisticsController` `/api/statistics/overview` và `/monthly` → `StatisticsService` → native query trong `RepairRequestRepository` |

✅ Đạt khi: đóng máy lại vẫn vẽ được luồng 1 và luồng 4 ra giấy.

### 1.4. Chín quy tắc bất biến

Đọc mục 3 trong `AGENTS.md` (vai trò khi đăng ký, BCrypt, blacklist, IDOR, serial duy nhất, ngày bảo hành, máy trạng thái, cách tính thống kê, định dạng lỗi). Đây gần như chắc chắn là nguồn câu hỏi vấn đáp, và cũng là thứ **không được phá** khi live code.

---

## Ngày 2 (15–16/12): Luyện live code

Mỗi bài dưới đây làm theo đúng quy trình: **(a)** tự liệt kê các file cần sửa trước khi hỏi AI, **(b)** dùng AI để viết code, **(c)** chạy thử, **(d)** giải thích lại từng thay đổi cho bạn cùng nhóm nghe, **(e)** dùng `git stash` hoặc `git checkout` để trả code về trạng thái cũ rồi làm bài tiếp theo.

`AGENTS.md`, mục 6, đã có sẵn 3 "pattern" (A, B, C). Gần như mọi đề thầy ra đều rơi vào một trong ba loại này.

### Bài 1: Thêm bộ lọc (Pattern A), mục tiêu dưới 15 phút
**Đề:** Kỹ thuật viên lọc phiếu theo **mức độ** (`severity`) và theo **khoảng ngày gửi** (`fromDate`, `toDate`).
- `RepairRequestController.searchAll`: thêm `@RequestParam(required = false)`. Ngày thì dùng `@DateTimeFormat(iso = DATE) LocalDate`.
- `RepairRequestService.searchRequests`: thêm `Predicate` vào `Specification` (`cb.equal`, `cb.greaterThanOrEqualTo(root.get("createdAt"), from.atStartOfDay())`).
- `TechRequestsPage.jsx`: thêm ô chọn hoặc ô ngày vào `filters`, rồi đưa vào `params`. Trang này đã tìm theo thời gian thực, nên chỉ cần thêm field là tự lọc.
- Bẫy hay gặp: `toDate` phải lấy **hết ngày** (`toDate.plusDays(1).atStartOfDay()` kèm `lessThan`).

### Bài 2: Khách hủy phiếu khi còn `PENDING` (Pattern B), mục tiêu dưới 25 phút
**Đề:** Thêm `PATCH /api/repair-requests/{id}/cancel` cho khách hàng.
- Service: tìm phiếu (`findLockedById`), **kiểm tra chủ sở hữu** (khác thì ném `AccessDeniedException`, trả 403), **kiểm tra trạng thái** (khác `PENDING` thì ném `BusinessException`, trả 400), đặt `CANCELLED`, rồi gọi `appendLog(...)`.
- Controller: `@PreAuthorize("hasRole('CUSTOMER')")`, lấy user từ `@AuthenticationPrincipal CustomUserDetails`.
- Frontend: thêm hàm vào `endpoints.js`, thêm nút "Hủy yêu cầu" ở `CustomerRequestDetailPage.jsx` (chỉ hiện khi `status === 'PENDING'`), dùng `useConfirm()` để hỏi xác nhận.
- Lúc vấn đáp phải nói được: **vì sao phải kiểm tra chủ sở hữu ở backend**, dù frontend đã ẩn nút rồi (lỗi IDOR: người dùng có thể gọi API trực tiếp bằng Postman).

### Bài 3: Khách đánh giá 1–5 sao sau khi `DELIVERED` (Pattern B), mục tiêu dưới 30 phút
- `entity/RepairRequest.java`: thêm `rating` (Integer) và `ratingComment`. Nhờ `ddl-auto: update`, Hibernate tự thêm cột khi khởi động lại.
- DTO request có `@Min(1) @Max(5)`. Thêm field vào `RepairRequestResponse` **và** `DtoMapper` (hay bị quên ở bước này).
- Service: kiểm tra chủ sở hữu, trạng thái phải là `DELIVERED`, và chỉ được đánh giá một lần.
- Frontend: hiện 5 ngôi sao ở trang chi tiết phía khách; phía kỹ thuật viên chỉ xem.

### Bài 4: Thêm biểu đồ thống kê (Pattern C), mục tiêu dưới 25 phút
**Đề:** Đếm số phiếu theo **loại thiết bị** (hoặc theo hãng).
- `RepairRequestRepository`: viết native query `SELECT c.name, COUNT(*) FROM repair_requests r JOIN customer_devices d … JOIN device_categories c … GROUP BY c.name`.
- Tạo DTO response, thêm hàm ở `StatisticsService`, thêm `@GetMapping("/by-category")` ở `StatisticsController` (controller này đã có `@PreAuthorize` cho cả class).
- `TechDashboardPage.jsx`: vẽ `BarChart` của Recharts, màu lấy từ `var(--chart-accent)`.

### Bài 5 (nếu còn thời gian): sửa một lỗi có sẵn
Chọn BUG-09 hoặc BUG-12 trong `docs/REVIEW_FINDINGS.md`. Thầy có thể hỏi "hệ thống còn lỗi gì không?", và trả lời được câu đó là điểm cộng.

✅ Đạt khi: mỗi người trong nhóm **tự tay** làm được ít nhất bài 1 và bài 2 trong thời gian mục tiêu.

### Cách dùng AI hiệu quả lúc live code
- Trước tiên cho AI đọc `AGENTS.md` (Claude Code và Cursor tự đọc). Viết đề kèm đúng tên file, ví dụ:
  > "Thêm endpoint PATCH /api/repair-requests/{id}/cancel cho CUSTOMER theo Pattern B trong AGENTS.md: kiểm tra chủ sở hữu, chỉ cho phép khi PENDING, ghi RepairStatusLog. Rồi thêm nút ở CustomerRequestDetailPage.jsx."
- **Đọc kỹ diff trước khi chấp nhận.** Thầy chấm việc bạn hiểu code, nên đừng dán code mà không đọc.
- Thử bằng giao diện **và** bằng Swagger hoặc Postman, cả trường hợp đúng lẫn sai (403, 400).

---

## Ngày 3 (16/12): Ôn vấn đáp và chạy thử như thi thật

### 3.1. Bộ câu hỏi hay gặp (mỗi câu tự trả lời trong 30–60 giây)

**Kiến trúc và Spring**
1. *Project có mấy tầng? Vì sao tách controller, service và repository?* Mỗi tầng một trách nhiệm: controller nhận HTTP, service giữ nghiệp vụ và transaction, repository truy cập DB. Tách ra thì dễ test, dễ thay thế, và nghiệp vụ không bị trộn với chuyện giao tiếp HTTP.
2. *Vì sao dùng DTO mà không trả thẳng Entity?* Để giấu `passwordHash`, tránh vòng lặp khi chuyển quan hệ JPA sang JSON, và giữ hợp đồng API ổn định. Việc chuyển đổi nằm trong `DtoMapper`.
3. *`@Transactional` dùng để làm gì?* Gom nhiều thao tác DB thành một khối: lỗi giữa chừng thì rollback toàn bộ (ví dụ đổi trạng thái và ghi log luôn đi cùng nhau).
4. *`findLockedById` là gì?* Khóa bi quan (pessimistic lock) trên dòng phiếu, để hai người không cùng đổi trạng thái một phiếu cùng lúc (ví dụ hai kỹ thuật viên cùng báo giá).
5. *Lọc động làm thế nào?* Dùng JPA `Specification`: mỗi tham số khác rỗng thì thêm một `Predicate`.
6. *Lỗi trả về theo định dạng chung bằng cách nào?* Nhờ `GlobalExceptionHandler` (`@RestControllerAdvice`), mỗi loại exception ứng với một mã HTTP: 400, 403, 404, 409.
7. *Bảng trong DB được tạo ra sao?* Bằng `spring.jpa.hibernate.ddl-auto: update`, Hibernate tự tạo hoặc thêm cột theo entity. Tài liệu bảng nằm ở `database/schema.sql`.

**Bảo mật**
8. *JWT hoạt động thế nào? Vì sao gọi là stateless?* Server ký token có hạn dùng (24 giờ). Mỗi request gửi kèm token, `JwtAuthenticationFilter` kiểm tra chữ ký rồi đặt user vào `SecurityContext`. Server không giữ session (`SessionCreationPolicy.STATELESS`).
9. *JWT stateless vậy đăng xuất kiểu gì?* Lưu mã băm SHA-256 của token vào bảng `revoked_tokens` (`TokenBlacklistService`), filter gặp token này thì trả 401. Danh sách lưu trong DB nên khởi động lại server vẫn còn, và token hết hạn sẽ tự được dọn.
10. *Mật khẩu lưu thế nào?* Băm bằng BCrypt (có salt, chạy chậm có chủ đích). Không bao giờ trả mật khẩu ra API.
11. *Phân quyền làm ở đâu?* Hai lớp: `@PreAuthorize` theo vai trò ở controller, và kiểm tra **chủ sở hữu** (IDOR) ở service.
12. *IDOR là gì? Ví dụ trong project?* Khách A đoán được ID phiếu của khách B rồi gọi API để xem hoặc phản hồi. Chặn bằng `request.getCustomer().getId().equals(customerId)`, sai thì trả 403.
13. *Đăng ký có tự chọn vai trò kỹ thuật viên được không?* Không, `AuthService` luôn gán cứng `Role.CUSTOMER`.

**Nghiệp vụ**
14. *Vẽ máy trạng thái.* PENDING → QUOTED → IN_PROGRESS hoặc CANCELLED; IN_PROGRESS → COMPLETED → DELIVERED. Ai được chuyển bước nào, và gọi endpoint nào.
15. *Lịch sử trạng thái lưu ở đâu?* Bảng `repair_status_logs`, ghi qua `appendLog` (người cập nhật, trạng thái, ghi chú, thời điểm).
16. *`totalAcceptedCost` tính thế nào?* Chỉ cộng `estimated_cost` của những phiếu có `quote_status = 'ACCEPTED'`.
17. *Serial trùng thì sao?* Service chuẩn hóa (cắt khoảng trắng, viết hoa) rồi kiểm tra trùng, kèm ràng buộc `UNIQUE` trong DB. Trùng thì trả 409.

**Frontend**
18. *Token được gửi kèm mọi request bằng cách nào?* Nhờ interceptor trong `axiosClient.js`. Gặp 401 thì xóa token và chuyển về `/login?expired=1`.
19. *Chặn trang theo vai trò thế nào?* `ProtectedRoute` với `allowedRoles`, sai vai trò thì chuyển đến `/403`. Đây chỉ là lớp giao diện, **bảo mật thật nằm ở backend**.
20. *Trạng thái đăng nhập toàn app lưu ở đâu?* `AuthContext` (React Context), khi tải lại trang thì gọi `/api/users/me` để khôi phục phiên.
21. *Validate form ở đâu?* Cả hai phía: `react-hook-form` ở client cho người dùng thấy lỗi ngay, và `@Valid` cùng các annotation trong DTO ở server (lớp bắt buộc).
22. *Vite proxy để làm gì?* Frontend gọi `/api`, Vite chuyển tiếp sang backend, nhờ vậy khi chạy dev không bị lỗi CORS.
23. *Tìm kiếm thời gian thực hoạt động thế nào?* Có debounce 300ms (`useDebouncedValue`) để không gọi API mỗi lần gõ phím. `useLiveQuery` chỉ nhận kết quả của lần gọi mới nhất, để phản hồi cũ đến chậm không ghi đè kết quả mới.

### 3.2. Chia phần trong nhóm
Mỗi người nhận sâu một mảng (ví dụ: bảo mật và JWT; phiếu và máy trạng thái; thống kê và DB; frontend), **nhưng ai cũng phải trả lời được câu 1, 8, 11, 12, 14**. Thầy hỏi từng cá nhân, nên không thể dựa vào người khác.

### 3.3. Chạy thử như thi thật (khoảng 1 tiếng)
Một người đóng vai thầy: ra một đề bất kỳ trong ngày 2, bấm giờ, rồi hỏi vặn 5 câu ngẫu nhiên trong mục 3.1. Đổi vai và làm 2 vòng.

---

## Ngày thi 17/12: Checklist

**Trước giờ thi**
- [ ] Laptop đã cắm sạc, Docker Desktop chạy sẵn, `docker compose up -d` thành công.
- [ ] Backend và frontend đều chạy được, đăng nhập được cả 3 tài khoản mẫu.
- [ ] Code đã commit sạch (`git status` không còn thay đổi). Nếu live code hỏng thì `git checkout .` để quay lại.
- [ ] Mở sẵn: VS Code hoặc IntelliJ, Swagger, trang web, công cụ AI.
- [ ] Có mạng (cho AI), và có sẵn phương án phát mạng từ điện thoại.

**Khi live code (giả sử có 20–30 phút)**
1. Phút 0–3: Đọc đề, **nói to** đề thuộc pattern nào (A, B hay C) và sẽ sửa những file nào. Chỉ riêng việc này đã gây ấn tượng tốt.
2. Phút 3–15: Đưa đề cho AI, đọc diff, chấp nhận từng phần.
3. Phút 15–22: Khởi động lại backend, thử trên giao diện, thử cả trường hợp sai.
4. Phút 22 trở đi: Giải thích cho thầy theo đúng thứ tự request đi qua: frontend, API, controller, service, DB.

**Khi trả lời vấn đáp**
- Trả lời theo khung: **"Cái gì, ở đâu (tên file hoặc hàm), vì sao"**. Ví dụ: "Phân quyền nằm ở `@PreAuthorize` trong controller, còn kiểm tra chủ sở hữu nằm ở service, vì frontend có thể bị vượt qua".
- Không biết thì nói **sẽ tìm ở file nào** rồi mở ra xem. Như vậy vẫn tốt hơn đoán bừa.
- Nếu được hỏi "nếu làm lại sẽ cải thiện gì": nêu 1–2 lỗi trong `REVIEW_FINDINGS.md` (múi giờ BUG-06, ký tự `%` và `_` khi tìm kiếm BUG-02) và cách sửa.

---

## Bảng tự chấm (đánh dấu khi tự làm được, không nhìn tài liệu)

| Mục | Người 1 | Người 2 | Người 3 | Người 4 |
|---|---|---|---|---|
| Chạy project từ đầu | | | | |
| Vẽ luồng đăng nhập JWT | | | | |
| Vẽ máy trạng thái và nói đúng ai làm bước nào | | | | |
| Live code Bài 1 dưới 15 phút | | | | |
| Live code Bài 2 dưới 25 phút | | | | |
| Trả lời 23 câu ở mục 3.1 | | | | |
