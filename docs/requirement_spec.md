# Đặc tả yêu cầu phần mềm
**TechCare — Quản lý bảo hành và sửa chữa thiết bị điện tử**

| Thông tin | Giá trị |
|---|---|
| Đề tài | Đề 16 |
| Mã tài liệu | SRS-DE16 |
| Phiên bản | 2.2, ngày 13/12/2026 |
| Phiên bản hệ thống đối chiếu | Nhánh develop, commit `8f59720` |
| Công nghệ | React, Java Spring Boot, PostgreSQL |
| Độc giả | Nhóm phát triển, người kiểm thử và giảng viên |

TechCare quản lý một lượt sửa chữa từ khi khách đăng ký thiết bị đến khi kỹ thuật viên bàn giao. Tài liệu quy định dữ liệu cần nhập, quyền truy cập, chuyển trạng thái, cách tính chỉ số và điều kiện nghiệm thu.

## Mục lục

| Mục | Nội dung | Trang Word |
|---|---|---|
| 1–3 | Mục tiêu, phạm vi, tác nhân, quyền truy cập và vòng đời phiếu | 3–5 |
| 4–5 | Tài khoản, hồ sơ và danh mục | 6–7 |
| 6–7 | Thiết bị, yêu cầu sửa chữa, ảnh và video | 8–9 |
| 8–9 | Báo giá, quyết định của khách và tiến độ | 10–11 |
| 10–11 | Tra cứu, phân trang và thống kê | 12–13 |
| 12–13 | Mô hình dữ liệu và quy tắc toàn vẹn | 14–15 |
| 14–16 | Hợp đồng REST API, phản hồi và mã lỗi | 16–18 |
| 17 | Giao diện và yêu cầu phi chức năng | 19 |
| 18–19 | Nghiệm thu, truy vết và nguồn đối chiếu | 20–21 |
| 20–21 | UC-01–06 · Tài khoản, hồ sơ và danh mục | 22–27 |
| 22–23 | UC-07–10 · Thiết bị, gửi yêu cầu và tệp đính kèm | 28–31 |
| 24–25 | UC-11–15 · Chi tiết phiếu, báo giá, phản hồi và bàn giao | 32–36 |
| 26–27 | UC-16–18 · Tra cứu, thống kê và ví dụ đối soát | 37–40 |
| 28–30 | Ví dụ API, từ điển phiếu và truy vết | 41–43 |
| 31 | Kịch bản nghiệm thu AC-14 đến AC-45 theo nghiệp vụ | 44–47 |

**Quy ước.** FR là yêu cầu chức năng, BR là quy tắc nghiệp vụ, NFR là yêu cầu phi chức năng và AC là tiêu chí nghiệm thu. KH là khách hàng (`CUSTOMER`). KTV là kỹ thuật viên (`TECHNICIAN`). Trong bảng API, “đã xác thực” bao gồm cả hai vai trò.

Trong từng use case (UC), đọc luồng chính theo số bước. Tại bước được dẫn, A là lựa chọn khác của tác nhân, E là ngoại lệ. Cột cuối nêu phản hồi và điểm quay lại hoặc điều kiện kết thúc. Mã FR và AC liên kết use case với yêu cầu và tiêu chí nghiệm thu.

Các trạng thái, mã lỗi, tên trường và đường dẫn API dùng định danh của hệ thống. Các kịch bản AC mô tả kết quả cần đạt. Tài liệu kiểm thử trong kho mã lưu bằng chứng của từng đợt chạy.

## 1. Mục tiêu và phạm vi

### 1.1 Mục tiêu nghiệp vụ

- KH có nơi quản lý hồ sơ liên hệ và thiết bị, gửi yêu cầu kèm bằng chứng, xem chẩn đoán và quyết định trước khi sửa.
- KTV có hàng đợi phiếu chờ, công cụ tra cứu, danh mục tham khảo, biểu mẫu báo giá và lịch sử cập nhật để theo dõi đến bàn giao.
- Đơn vị sửa chữa biết số phiếu, lượng hoàn thành, thời gian xử lý và chi phí dự kiến đã được khách chấp thuận.

### 1.2 Phạm vi đề bài và phần đã triển khai thêm

| Nhóm | Kết quả người dùng nhận được |
|---|---|
| Tài khoản và phân quyền | Đăng ký, đăng nhập, đăng xuất, cập nhật hồ sơ và giới hạn dữ liệu theo vai trò, quyền sở hữu. |
| Danh mục và thiết bị | KTV quản lý hãng và loại. KH quản lý thiết bị của mình, bảo toàn serial duy nhất và thông tin bảo hành. |
| Yêu cầu và báo giá | KH gửi phiếu. KTV ghi chẩn đoán, quyết định bảo hành và chi phí. KH đồng ý hoặc từ chối. |
| Tiến độ | KTV đánh dấu sửa xong và bàn giao. KH xem lịch sử và thời điểm xử lý. |
| Tra cứu và thống kê | KTV tra cứu thiết bị, phiếu và xem các chỉ số theo dữ liệu đã lưu. |
| Bổ sung đã triển khai | Đính kèm ảnh/video khi tạo phiếu, chống ghi đè từ bản chỉnh sửa cũ và phục hồi từng vùng giao diện sau lỗi tải. |

Ngoài phạm vi gồm thanh toán, hóa đơn, kho linh kiện, gửi email/SMS, khôi phục mật khẩu qua email, đồng bộ với hãng và điều phối kỹ thuật viên theo chi nhánh. Chi phí trong báo giá phục vụ quyết định của khách và thống kê chấp thuận.

## 2. Tác nhân và phân quyền

| Thao tác | Khách chưa đăng nhập | KH | KTV |
|---|---|---|---|
| Đăng ký tài khoản, đăng nhập | Có | Có qua màn hình công khai | Có qua màn hình công khai |
| Xem, sửa hồ sơ và đăng xuất | — | Tài khoản hiện tại | Tài khoản hiện tại |
| Đọc danh mục hãng, loại | — | Có | Có |
| Thêm, sửa, xóa hãng hoặc loại | — | — | Có |
| Đăng ký, sửa, xóa thiết bị cá nhân | — | Thiết bị của mình | — |
| Tra cứu hồ sơ thiết bị | — | — | Có |
| Gửi yêu cầu sửa chữa | — | Thiết bị của mình | — |
| Xem chi tiết, lịch sử và tệp của phiếu | — | Phiếu của mình | Có |
| Lập báo giá và cập nhật tiến độ | — | — | Có |
| Đồng ý hoặc từ chối báo giá | — | Phiếu của mình | — |
| Tra cứu toàn bộ phiếu, xem thống kê | — | — | Có |

**BR-01 — Danh tính.** Máy chủ lấy người thực hiện từ token hợp lệ và xác minh vai trò. Với dữ liệu cá nhân, máy chủ kiểm tra chủ sở hữu của thiết bị hoặc phiếu. Điều hướng giao diện hỗ trợ người dùng tìm chức năng đúng vai trò.

**BR-02 — Phạm vi dữ liệu.** Người dùng xem và chỉnh sửa hồ sơ của chính mình. KTV xem thông tin liên hệ cần thiết trong hồ sơ phiếu. Phản hồi tài khoản chỉ chứa các trường được định nghĩa ở mục 16.

**BR-03 — Cấp vai trò.** Tài khoản tự đăng ký nhận vai trò KH. Tài khoản KTV do phía vận hành cấp, chẳng hạn qua dữ liệu khởi tạo dành cho demo.

## 3. Vòng đời phiếu sửa chữa

| Trạng thái trước | Tác nhân và hành động | Trạng thái sau | Trạng thái báo giá |
|---|---|---|---|
| Chưa có phiếu | KH gửi yêu cầu | PENDING — Chờ tiếp nhận | NOT_QUOTED |
| PENDING | KTV kiểm tra và gửi báo giá | QUOTED — Chờ duyệt báo giá | PENDING_APPROVAL |
| QUOTED | KH đồng ý | IN_PROGRESS — Đang sửa chữa | ACCEPTED |
| QUOTED | KH từ chối | CANCELLED — Đã từ chối sửa chữa | REJECTED |
| IN_PROGRESS | KTV xác nhận sửa xong | COMPLETED — Đã sửa xong | ACCEPTED |
| COMPLETED | KTV xác nhận bàn giao | DELIVERED — Đã bàn giao | ACCEPTED |

**BR-04 — Phiếu đang mở.** PENDING, QUOTED, IN_PROGRESS và COMPLETED đều tính là đang mở. Mỗi thiết bị được có tối đa một phiếu đang mở. DELIVERED và CANCELLED là trạng thái kết thúc, cho phép gửi phiếu mới trên cùng thiết bị.

**BR-05 — Nhật ký.** Tạo phiếu và mỗi chuyển trạng thái thành công ghi một mốc gồm trạng thái mới, người cập nhật, thời điểm và ghi chú. Lịch sử sắp tăng theo thời điểm, dùng ID để phân thứ tự khi thời điểm bằng nhau. Thao tác bị từ chối không tạo mốc.

**BR-06 — Thời điểm hoàn thành.** Hệ thống đặt `completedAt` khi vào COMPLETED, giữ thời điểm này khi bàn giao. Thời gian chờ khách duyệt nằm trong khoảng đo từ lúc gửi đến lúc sửa xong.

**Ví dụ.** KH gửi phiếu và từ chối báo giá. Phiếu kết thúc ở CANCELLED với ba mốc PENDING, QUOTED, CANCELLED. KH vẫn xem được lịch sử và có thể gửi phiếu khác cho thiết bị đó.

## 4. Tài khoản và hồ sơ

### FR-01 Đăng ký tài khoản KH

**Đầu vào.** Họ tên 2–100 ký tự sau khi chuẩn hóa, email đúng định dạng và tối đa 150 ký tự, mật khẩu từ 8 ký tự và tối đa 72 byte UTF-8, số điện thoại 9–15 chữ số cho phép dấu + đầu chuỗi, địa chỉ tùy chọn tối đa 500 ký tự. Hệ thống bỏ dấu cách và dấu gạch nối trong điện thoại. Ô xác nhận mật khẩu thuộc form.

**Luồng.** KH nhập thông tin và xác nhận mật khẩu. Máy chủ chuẩn hóa email, kiểm tra duy nhất, băm mật khẩu bằng BCrypt, lưu vai trò KH và cấp token. Email đã dùng trả 409. Trường sai nhận lý do tại trường khi phản hồi có `fieldErrors`.

### FR-02 Đăng nhập và phục hồi phiên

**Luồng.** Người dùng nhập email và mật khẩu. Xác thực thành công đưa KH đến danh sách thiết bị, KTV đến tổng quan. Thông tin đăng nhập sai nhận thông báo chung và HTTP 401. Khi tải hồ sơ phiên lỗi tạm thời, trang cần xác thực cho thử lại hoặc trở về đăng nhập. Hai form công khai vẫn mở được.

### FR-03 Đăng xuất

**Luồng.** Máy chủ thu hồi token phiên hiện tại đến thời điểm hết hạn. Khi thành công, giao diện xóa phiên cục bộ và đồng bộ trạng thái giữa các tab. Token thiếu, hết hạn hoặc đã thu hồi không dùng được cho API cần xác thực.

### FR-04 Xem và cập nhật hồ sơ

Hồ sơ hiển thị email, vai trò, họ tên, điện thoại và địa chỉ. Người dùng sửa ba trường liên hệ theo giới hạn của FR-01. Form gửi `expectedUpdatedAt`. Bản cũ nhận `PROFILE_CHANGED`, giữ bản nháp đến khi người dùng chọn tải bản mới. Nút khôi phục đặt lại các giá trị đã lưu trên form.

## 5. Danh mục hãng và loại thiết bị

### FR-05 Quản lý hãng

Hai vai trò được đọc danh sách hãng đã xác thực, sắp theo tên. KTV được tạo, sửa và xóa hãng. Tên bắt buộc, tối đa 100 ký tự và duy nhất sau khi bỏ khoảng trắng hai đầu, không phân biệt hoa thường. Mô tả tùy chọn, tối đa 2.000 ký tự.

### FR-06 Quản lý loại thiết bị

KTV quản lý tên loại, mô tả, số tháng bảo hành tham khảo và ghi chú chính sách. Tên tuân theo quy tắc của FR-05 trong danh mục loại. Số tháng là số nguyên 0–120. Mô tả và ghi chú chính sách đều tùy chọn, mỗi trường tối đa 2.000 ký tự. Form thêm loại gợi ý 12 tháng.

### Quy tắc lưu và phục hồi

| Điều kiện | Kết quả |
|---|---|
| Tên đã tồn tại trong cùng danh mục | `409 NAME_EXISTS`. Người dùng sửa tên trước khi gửi lại. |
| Đang có thiết bị dùng hãng hoặc loại | `409 RESOURCE_IN_USE` khi xóa. Các liên kết được giữ nguyên. |
| Bản đang sửa cũ hơn bản đã lưu | `409 CATALOG_CHANGED` hoặc `CONCURRENT_UPDATE` nếu hai lần ghi giao nhau. |
| Tải lại sau xung đột | Form hiển thị dữ liệu mới. Người dùng được báo trước là tải lại sẽ bỏ chỉnh sửa chưa lưu. |
| Mục đã bị xóa | API trả 404. Tải lại đồng bộ danh sách và đóng form sửa mục đã mất. |

**BR-07 — Hiệu lực tham khảo.** Đổi số tháng của một loại làm thay đổi giá trị gợi ý ở form đăng ký thiết bị, còn hạn bảo hành lưu trên thiết bị hiện có được giữ nguyên. Đổi tên danh mục cập nhật nhãn hiển thị theo liên kết hiện hành.

## 6. Thiết bị của khách hàng

### FR-07 Đăng ký thiết bị

| Trường | Điều kiện |
|---|---|
| `brandId`, `categoryId` | Bắt buộc, tham chiếu hãng và loại tồn tại. |
| `deviceName`, `model` | Bắt buộc. Giới hạn lần lượt 150 và 100 ký tự. |
| `serialNumber` | Bắt buộc, tối đa 100 ký tự. Chuẩn hóa bỏ khoảng trắng hai đầu và chuyển chữ hoa. Duy nhất toàn hệ thống. |
| `purchaseDate` | Bắt buộc, dạng YYYY-MM-DD. Không sau ngày hiện tại theo giờ Việt Nam. |
| `warrantyEndDate` | Bắt buộc, dạng YYYY-MM-DD. Bằng hoặc sau ngày mua. |

Hạn gợi ý bằng ngày mua cộng số tháng của loại thiết bị. Nếu tháng đích có ít ngày hơn, lấy ngày cuối tháng. Thời hạn 0 tháng cho kết quả bằng ngày mua. Hạn tự cập nhật khi khách đổi ngày mua hoặc loại trong chế độ gợi ý. Khách có thể nhập hạn thực tế.

### FR-08 Xem, sửa, xóa thiết bị cá nhân

KH xem danh sách của mình, tìm theo tên, serial, model hoặc hãng và xem tình trạng bảo hành. Khi sửa thiết bị hiện có, form lấy hạn đã lưu. Khi gửi sửa, form kèm `expectedVersion`. Xung đột trả `DEVICE_CHANGED` và cho tải lại. Nếu tải lại thất bại, bản nháp còn trong form.

**BR-08 — Khóa lịch sử.** Thiết bị đã từng có phiếu giữ nguyên thông tin đăng ký và không được xóa. API trả `DEVICE_HAS_HISTORY`; giao diện khóa nút sửa, xóa sau khi cập nhật danh sách. Nếu thiết bị bị xóa ở nơi khác, tải lại loại mục đó khỏi danh sách.

## 7. Yêu cầu sửa chữa và tệp đính kèm

### FR-09 Gửi yêu cầu sửa chữa

KH chọn thiết bị của mình, nhập mô tả lỗi 10–5.000 ký tự sau khi bỏ khoảng trắng hai đầu và chọn một mức độ `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`. Mức mặc định trên form là `MEDIUM`. Máy chủ xác minh thiết bị hợp lệ và chưa có phiếu đang mở.

Khi tạo thành công, máy chủ sinh mã `REQ-YYYYMM-NNNN` với năm/tháng tại Việt Nam và số thứ tự tối thiểu bốn chữ số, ghi `createdAt`, trạng thái PENDING, báo giá NOT_QUOTED và mốc nhật ký đầu tiên. Nếu tab khác đã gửi phiếu, API trả 409. Form tải lại thiết bị và phiếu, giữ nội dung nhập để khách chủ động chọn lại.

### FR-10 Xem lịch sử và chi tiết

KH xem danh sách phiếu của mình, lọc theo trạng thái và mở chi tiết để xem thiết bị, mô tả lỗi, chẩn đoán, báo giá, kết luận bảo hành và tiến độ. KTV mở chi tiết từ danh sách toàn hệ thống. Phiếu chưa có báo giá hiển thị trạng thái chờ kiểm tra.

### FR-17 Đính kèm ảnh và video

Ảnh và video là tùy chọn khi tạo phiếu. Tối đa 5 tệp, tổng tối đa 50 MiB. JPG/JPEG, PNG, WebP tối đa 5 MiB mỗi ảnh. MP4, WebM tối đa 20 MiB mỗi video. Máy chủ kiểm tra định dạng và nội dung theo kiểu tệp, kiểm tra cấu trúc và dữ liệu của video. Tên hiển thị giới hạn 200 ký tự và giữ phần mở rộng được hỗ trợ.

Nếu tải lên hoặc ghi tệp thất bại, hệ thống hoàn tác tạo phiếu và metadata, đồng thời dọn tệp đã ghi trong giao dịch. KH chủ phiếu và KTV được xem hoặc tải xuống. Khi xem trước lỗi, người dùng có thể thử tải lại hoặc tải xuống khi nội dung đã tải được. Khả năng phát video phụ thuộc codec của trình duyệt.

## 8. Tiếp nhận và báo giá

### FR-11 Kiểm tra, lập và xem lại báo giá

**Tiền điều kiện.** KTV đã xác thực và phiếu ở PENDING. Lập báo giá đồng thời ghi KTV phụ trách và chuyển phiếu sang QUOTED.

| Trường | Quy tắc |
|---|---|
| `inspectionResult` | Bắt buộc, 10–5.000 ký tự sau khi chuẩn hóa. |
| `rootCause` | Bắt buộc, 3–2.000 ký tự sau khi chuẩn hóa. |
| `warrantyStatus` | Bắt buộc, IN_WARRANTY hoặc OUT_OF_WARRANTY. |
| `estimatedCost` | Bắt buộc, số VNĐ từ 0 đến 9.999.999.999,99, tối đa 2 chữ số thập phân. |
| `note` | Tùy chọn, tối đa 2.000 ký tự. Nhật ký dùng ghi chú lập báo giá mặc định khi bỏ trống. |

**BR-09 — Bảo hành.** Hạn của thiết bị có hiệu lực đến hết ngày được lưu, tính theo Việt Nam tại thời điểm lập báo giá. Máy chủ từ chối IN_WARRANTY nếu đã hết hạn. Thiết bị còn hạn có thể nhận OUT_OF_WARRANTY theo kết quả kiểm tra. KTV nhập chi phí, kể cả 0. Đổi quyết định bảo hành trên form giữ nguyên chi phí đã nhập.

**BR-10 — Công bố báo giá.** Hai KTV gửi đồng thời chỉ có một báo giá được lưu. Phiếu không còn PENDING thì không lập báo giá mới. Chi tiết phiếu hiển thị riêng thời hạn thiết bị và kết luận áp dụng cho lần sửa, cùng nguyên nhân lỗi, chi phí và tình trạng phản hồi.

## 9. Phản hồi báo giá và theo dõi tiến độ

### FR-12 Đồng ý hoặc từ chối báo giá

KH chủ phiếu xem kết quả kiểm tra, nguyên nhân, quyết định bảo hành và chi phí ở phiếu QUOTED. Giao diện xác nhận với mã phiếu và chi phí. KH gửi `action` là ACCEPT hoặc REJECT, kèm ghi chú tùy chọn tối đa 2.000 ký tự.

- ACCEPT chuyển sang IN_PROGRESS và giữ chi phí đã công bố để tính vào thống kê chấp thuận.
- REJECT chuyển sang CANCELLED, giữ báo giá và lý do đã ghi trong lịch sử.
- Nếu phiếu đã được phản hồi, máy chủ từ chối thao tác tiếp theo. Giao diện tải lại trạng thái hiện tại.

### FR-13 Xác nhận sửa xong và bàn giao

KTV xác nhận COMPLETED khi phiếu IN_PROGRESS, sau đó xác nhận DELIVERED khi phiếu COMPLETED. Giao diện và API đều yêu cầu ghi chú từ 3 đến 2.000 ký tự sau khi bỏ khoảng trắng. Hệ thống ghi thời điểm và người thao tác. Form bàn giao bắt đầu với ghi chú trống.

### FR-19 Ghi nhận linh kiện và duyệt chi phí phát sinh

KTV chỉ thêm, đổi số lượng hoặc xóa linh kiện của phiếu IN_PROGRESS đã được chấp thuận. Tên linh kiện tối đa 150 ký tự, số lượng nguyên từ 1 đến 9.999, đơn giá nguyên không âm tối đa 10 chữ số. Mỗi thay đổi được ghi vào lịch sử cùng người thực hiện và thời điểm. Biểu mẫu chưa lưu chặn xác nhận sửa xong cho đến khi lưu hoặc hủy.

- Báo giá mới lưu riêng tiền công bằng giá ban đầu. Mỗi lần thay đổi, hệ thống tính tổng từ tiền công và các tích số lượng × đơn giá hiện có.
- Báo giá cũ chưa có tiền công riêng được coi là trọn gói. Tổng bằng giá lớn hơn giữa giá gói và tổng linh kiện. Giá gói 920.000 ₫ với linh kiện 920.000 ₫ vẫn có tổng 920.000 ₫.
- Phiếu IN_WARRANTY có báo giá 0 ₫ được bảo hành toàn bộ. Chi phí nội bộ vẫn được ghi nhận, khách trả 0 ₫. Các phiếu khác dùng tổng chi phí làm số tiền đề xuất.
- Phần vượt báo giá gốc cần được chính chủ phiếu duyệt. Khi đang chờ hoặc bị từ chối, phiếu vẫn IN_PROGRESS và không thể hoàn tất. Thay đổi thực sự trên bảng linh kiện làm mất hiệu lực quyết định trước và tính lại phần phát sinh. Nếu không còn vượt giá thì không cần duyệt bổ sung.
- Phiên bản chung của bảng chi phí tăng sau mỗi thay đổi hoặc phản hồi. Khi phiên bản gửi lên đã cũ, API trả 409 và giao diện tải lại. Danh sách và chi tiết dùng cùng số tiền dành cho khách. Thống kê báo giá được chấp thuận vẫn dùng giá gốc theo FR-15.

### FR-16 Bảo toàn giao dịch và lịch sử

API kiểm tra trạng thái hiện hành trong giao dịch. Mỗi yêu cầu thành công cập nhật phiếu và ghi một nhật ký. Hệ thống lấy lại dữ liệu khi gặp thao tác đã xử lý ở tab khác. Báo giá đã công bố, phản hồi của khách và thời điểm sửa xong được lưu để xem lại sau bàn giao.

**Điểm phân biệt khi nghiệm thu.** Một thiết bị có phiếu COMPLETED vẫn đang trong quy trình. Chỉ khi bàn giao hoặc từ chối sửa chữa mới mở được yêu cầu mới trên thiết bị đó.

## 10. Tra cứu và phân trang

### FR-14 Tra cứu phiếu cho KTV

| Bộ lọc | Hành vi |
|---|---|
| Mã phiếu | Tìm chứa chuỗi, không phân biệt hoa thường, tối đa 100 ký tự. |
| Khách hàng | Một từ khóa tối đa 100 ký tự khớp tên, điện thoại hoặc serial. |
| Loại thiết bị | ID nguyên dương của loại thiết bị. |
| Trạng thái | Một giá trị trạng thái hợp lệ trong mục 3. |
| Phân trang | `page` từ 0, mặc định 0. `size` từ 1–100, mặc định 10. Sắp ngày tạo giảm dần rồi ID giảm dần. |

Các nhóm điều kiện được kết hợp đồng thời. Ký tự `%` và `_` được tìm theo nghĩa văn bản. Bộ lọc mới về trang đầu. Nếu trang đang xem vượt phạm vi vì dữ liệu thay đổi, giao diện lấy lại trang hợp lệ. Khi đang tải hoặc lỗi, kết quả và phân trang của truy vấn trước được ẩn.

### FR-18 Tra cứu hồ sơ thiết bị cho KTV

KTV tìm theo serial chứa chuỗi, mã KH và loại thiết bị. Serial tối đa 100 ký tự. ID khách hàng và loại phải là số nguyên dương nếu được nhập. Bảng hiển thị thiết bị, hãng, loại, model, chủ sở hữu, ngày mua và hạn bảo hành. Giao diện có trạng thái đang tải, trống, lỗi và thử lại.

**Ví dụ.** KTV lọc mã phiếu chứa `REQ-202612` và trạng thái DELIVERED. Kết quả chỉ gồm phiếu có mã khớp và đã bàn giao. Từ khóa `_` không tự khớp với mọi mã.

## 11. Thống kê cho kỹ thuật viên

### FR-15 Tổng quan và biểu đồ tháng

| Chỉ số | Cách tính |
|---|---|
| Tổng yêu cầu | Đếm tất cả phiếu. |
| Phiếu hoàn thành | Đếm COMPLETED và DELIVERED. |
| Phiếu chờ và đang sửa | Đếm riêng PENDING và IN_PROGRESS. |
| Thời gian xử lý trung bình | Trung bình số giờ từ `createdAt` đến `completedAt` trên các phiếu có mốc hoàn thành. Làm tròn 2 chữ số, null nếu chưa có mốc. |
| Tổng chi phí được chấp nhận | Tổng `estimatedCost` của phiếu có `quoteStatus = ACCEPTED`, đơn vị VNĐ. |

KPI tổng quan tính trên toàn bộ dữ liệu. Biểu đồ trả đúng 12 tháng theo năm từ 2000 đến 2100, mặc định năm hiện tại ở Việt Nam. Mỗi tháng nhóm theo **tháng tạo phiếu** tại Việt Nam và hiển thị tổng phiếu, số phiếu hiện đã hoàn thành và tổng chi phí được chấp nhận. Giá trị đếm và chi phí của tháng trống bằng 0.

Tổng quan, biểu đồ tháng và danh sách chờ tiếp nhận có trạng thái tải và thử lại riêng. Đổi năm cập nhật biểu đồ và bảng tháng. KTV có thể mở bảng dữ liệu thay cho việc đọc giá trị trực tiếp trên biểu đồ.

**Ví dụ tính.** Một phiếu bàn giao giá 200.000 ₫ mất 24 giờ, một phiếu sửa xong giá 300.000 ₫ mất 48 giờ, một phiếu đang sửa được duyệt giá 100.000 ₫ và một phiếu từ chối giá 400.000 ₫. Tổng phiếu là 4, hoàn thành 2, thời gian trung bình 36 giờ và chi phí chấp thuận 600.000 ₫.

## 12. Mô hình dữ liệu

| Thực thể | Dữ liệu chính và ràng buộc |
|---|---|
| `users` | ID, họ tên, email duy nhất, băm mật khẩu, điện thoại, địa chỉ, vai trò, cờ hoạt động, thời điểm tạo và cập nhật. |
| `brands` | ID, tên duy nhất, mô tả, phiên bản và thời điểm tạo. |
| `device_categories` | ID, tên duy nhất, mô tả, số tháng tham khảo, ghi chú chính sách, phiên bản và thời điểm tạo. |
| `customer_devices` | ID, FK chủ sở hữu, hãng và loại, tên thiết bị, model, serial duy nhất, ngày mua, hạn bảo hành, phiên bản và thời điểm tạo. |
| `repair_parts` | ID, phiếu, tên, số lượng và đơn giá linh kiện. |
| `repair_requests` | ID, mã phiếu duy nhất, tiền công, phiên bản bảng chi phí, phản hồi phát sinh, FK thiết bị, KH, KTV phụ trách tùy chọn, mô tả, mức độ, chẩn đoán, nguyên nhân, bảo hành, chi phí, hai trạng thái và thời điểm. |
| `repair_status_logs` | ID, FK phiếu và người cập nhật, trạng thái, ghi chú và thời điểm. |
| `repair_attachments` | ID, FK phiếu, tên hiển thị, khóa lưu trữ duy nhất, MIME, dung lượng byte và thời điểm tạo. |
| `revoked_tokens` | Giá trị băm của token bị thu hồi và thời điểm hết hạn. |

### Quan hệ chính

- Một KH sở hữu nhiều thiết bị và gửi nhiều phiếu. Mỗi thiết bị thuộc một hãng và một loại.
- Một thiết bị có thể có nhiều phiếu theo thời gian. Phiếu gắn một KH và có thể gắn một KTV phụ trách sau báo giá.
- Một phiếu có nhiều mốc lịch sử và từ 0 đến 5 tệp. Mỗi mốc liên kết đúng một người thực hiện.
- Nội dung tệp được lưu trong thư mục máy chủ. PostgreSQL giữ metadata và liên kết với phiếu.

Sơ đồ ERD đầy đủ và sơ đồ tuần tự được duy trì trong [Thiết kế hệ thống](SYSTEM_DESIGN.md).

## 13. Toàn vẹn dữ liệu và cập nhật đồng thời

| Mã | Quy tắc và tác động |
|---|---|
| BR-11 | Email, serial, tên hãng và tên loại dùng ràng buộc duy nhất trong phạm vi tương ứng. Validation và PostgreSQL cùng bảo vệ dữ liệu khi yêu cầu đến đồng thời. |
| BR-12 | Khóa ngoại bảo vệ liên kết giữa phiếu, thiết bị, danh mục, người sử dụng và nhật ký. Ngày hết hạn bằng hoặc sau ngày mua. |
| BR-13 | Tạo phiếu và sửa hoặc xóa thiết bị kiểm tra dưới khóa thiết bị. Ràng buộc một phiếu mở được thực thi ở cơ sở dữ liệu. |
| BR-14 | Form sửa hãng, loại và thiết bị gửi phiên bản đã đọc. Form sửa hồ sơ gửi thời điểm cập nhật đã đọc. Khi có xung đột, dữ liệu mới hơn được giữ. |
| BR-15 | API PUT cũ vẫn chấp nhận body thiếu `expectedVersion` hoặc `expectedUpdatedAt` để tương thích. Kiểm tra bản đã đọc áp dụng khi client gửi trường tương ứng. |
| BR-16 | Phiếu, nhật ký và dữ liệu tệp được quản lý theo giao dịch tạo phiếu. Tệp chứa nội dung được dọn khi giao dịch hoàn tác sau ghi. |
| BR-17 | Kết quả báo giá và nhật ký được bảo toàn khi khách từ chối. Phiếu kết thúc vẫn tham gia lịch sử và tổng số phiếu. |

Thời điểm nghiệp vụ truyền qua API theo ISO 8601 có độ lệch múi giờ. Ngày mua và hạn bảo hành là ngày lịch. Tạo mã phiếu, xác định hôm nay và nhóm thống kê tháng dùng `Asia/Ho_Chi_Minh`.

Cột `version` của hãng, loại và thiết bị mặc định 0 cho dữ liệu trước bản cập nhật. Cấu hình phát triển cho phép Hibernate bổ sung cột trong PostgreSQL. Script [schema.sql](../database/schema.sql) mô tả cấu trúc cài mới.

## 14. REST API tài khoản, danh mục và thiết bị

Tiền tố chung `/api`. Các đường dẫn bên dưới được viết tương đối với tiền tố. Body dùng JSON, trừ biến thể tải tệp ở mục 15.

| Phương thức và đường dẫn | Quyền | Đầu vào và phản hồi thành công |
|---|---|---|
| POST `/auth/register` | Công khai | FR-01. Trả 201, token và tài khoản. |
| POST `/auth/login` | Công khai | `email`, `password`. Trả 200, token và tài khoản. |
| POST `/auth/logout` | Đã xác thực | Token hiện tại. Trả 200, thông báo. |
| GET `/users/me` | Đã xác thực | Trả 200, hồ sơ người gọi. |
| PUT `/users/me` | Đã xác thực | `fullName`, `phone`, `address`, mốc `expectedUpdatedAt` tùy chọn. Trả 200, hồ sơ đã lưu. |
| GET `/brands` | Đã xác thực | Trả 200, mảng hãng. |
| POST `/brands` | KTV | `name`, `description`. Trả 201, hãng mới. |
| PUT `/brands/{id}` | KTV | Dữ liệu hãng và `expectedVersion` tùy chọn. Trả 200. |
| DELETE `/brands/{id}` | KTV | Trả 200, thông báo xóa. |
| GET `/categories` | Đã xác thực | Trả 200, mảng loại. |
| POST `/categories` | KTV | `name`, `description`, `defaultWarrantyMonths`, `warrantyPolicyNote`. Trả 201. |
| PUT `/categories/{id}` | KTV | Dữ liệu loại và `expectedVersion` tùy chọn. Trả 200. |
| DELETE `/categories/{id}` | KTV | Trả 200, thông báo xóa. |
| GET `/devices/my` | KH | Trả 200, mảng thiết bị của mình cùng dấu hiệu lịch sử. |
| POST `/devices` | KH | Trường theo FR-07. Trả 201, thiết bị mới. |
| PUT `/devices/{id}` | KH sở hữu | Dữ liệu thiết bị và `expectedVersion` tùy chọn. Trả 200. |
| DELETE `/devices/{id}` | KH sở hữu | Trả 200, thông báo xóa. |
| GET `/devices` | KTV | `serialNumber`, `customerId`, `categoryId` tùy chọn. Trả 200, mảng thiết bị. |

## 15. REST API phiếu, tệp và thống kê

| Phương thức và đường dẫn | Quyền | Đầu vào và phản hồi thành công |
|---|---|---|
| POST `/repair-requests` | KH | `deviceId`, `issueDescription`, `severity`. JSON hoặc multipart. Trả 201, phiếu mới. |
| GET `/repair-requests/my` | KH | `status` tùy chọn. Trả 200, mảng phiếu của KH. |
| GET `/repair-requests` | KTV | Bộ lọc và phân trang theo FR-14. Trả 200, trang kết quả. |
| GET `/repair-requests/{id}` | KH chủ phiếu hoặc KTV | Trả 200, phiếu và toàn bộ nhật ký. |
| GET `/repair-requests/{id}/attachments` | KH chủ phiếu hoặc KTV | Trả 200, mảng metadata. |
| GET `/repair-requests/{id}/attachments/{attachmentId}/content` | KH chủ phiếu hoặc KTV | Trả nội dung nhị phân, MIME và tên tệp. ID tệp phải thuộc phiếu. |
| PUT `/repair-requests/{id}/quote` | KTV | Body theo FR-11. Trả 200, phiếu sau báo giá. |
| PATCH `/repair-requests/{id}/quote-response` | KH chủ phiếu | `action`, `note` tùy chọn. Trả 200, phiếu sau quyết định. |
| POST `/repair-requests/{id}/parts` | KTV | `name`, `quantity`, `unitPrice`. Query `expectedVersion` tùy chọn. Trả 201 và bảng chi phí. |
| PATCH `/repair-requests/{id}/parts/{partId}` | KTV | `quantity`, `expectedVersion`. Trả 200 và bảng chi phí. |
| DELETE `/repair-requests/{id}/parts/{partId}` | KTV | Query `expectedVersion` bắt buộc. Trả 200 và bảng chi phí. |
| PATCH `/repair-requests/{id}/extra-cost-response` | KH chủ phiếu | `accept` kiểu boolean và `expectedVersion` lấy từ `costs.version`. Trả 200 và chi tiết phiếu. |
| PATCH `/repair-requests/{id}/status` | KTV | Giao diện gửi thêm `expectedCostVersion` khi xác nhận hoàn tất. `status` là COMPLETED hoặc DELIVERED theo trạng thái trước, `note` bắt buộc. Trả 200. |
| GET `/statistics/overview` | KTV | Trả 200, KPI toàn hệ thống. |
| GET `/statistics/monthly` | KTV | `year` tùy chọn. Trả 200, mảng đúng 12 tháng. |

**Multipart.** Dùng `multipart/form-data`, phần `request` mang JSON với `Content-Type: application/json`, lặp phần `files` cho mỗi tệp. Giới hạn nghiệp vụ ở FR-17. Giới hạn multipart máy chủ là 20 MB mỗi tệp và 51 MB mỗi request. Hai dạng tạo phiếu dùng chung phương thức, đường dẫn và quy tắc nghiệp vụ.

**Tải tệp.** Phản hồi không lưu vào cache. Header tên tệp hỗ trợ UTF-8. Trình duyệt lấy nội dung theo quyền hiện tại và hiển thị hoặc tải xuống.

## 16. Phản hồi API và mã lỗi

| Nhóm | Các trường mà giao diện sử dụng |
|---|---|
| Xác thực và hồ sơ | `accessToken`, `tokenType`, `user`. Hồ sơ có `id`, `fullName`, `email`, `phone`, `address`, `role`, `isActive`, `createdAt`, `updatedAt`. |
| Danh mục và thiết bị | ID và dữ liệu nghiệp vụ của mục tương ứng, `createdAt`, `version`. Thiết bị có thêm `underWarranty`. Danh sách cá nhân có `hasRequests` và `openRequestCode` nếu có phiếu mở. |
| Phiếu | `id`, `requestCode`, khách, thiết bị, KTV, mô tả, mức độ, trường báo giá, `status`, `quoteStatus`, các mốc thời gian và `statusLogs`. Các trường chẩn đoán và báo giá có thể null trước khi tiếp nhận. |
| Phân trang và tệp | Trang trả `content`, `number`, `size`, `totalElements`, `totalPages`. Metadata tệp có `id`, `originalName`, `contentType`, `sizeBytes`, `createdAt`. |
| Thống kê | Tổng quan trả `totalRequests`, `completedRequests`, `pendingRequests`, `inProgressRequests`, `avgProcessingHours`, `totalAcceptedCost`. Mỗi tháng trả `month`, `totalRequests`, `completedRequests`, `acceptedRevenue`. |

Lỗi API có `timestamp`, `status`, `error`, `message` và `fieldErrors`. Giao diện dùng thông báo máy chủ và đặt lỗi theo trường tại những biểu mẫu hỗ trợ.

| HTTP | Nhóm lỗi |
|---|---|
| 400 | `VALIDATION_ERROR`, `UNKNOWN_FIELD`, `INVALID_STATE`. |
| 401 / 403 | `INVALID_CREDENTIALS` hoặc `UNAUTHENTICATED` / `FORBIDDEN`. |
| 404 / 405 | `NOT_FOUND` / `METHOD_NOT_ALLOWED`. |
| 409 | `EMAIL_EXISTS`, `SERIAL_EXISTS`, `NAME_EXISTS`, `OPEN_REQUEST_EXISTS`, `DEVICE_HAS_HISTORY`, `RESOURCE_IN_USE`, `PROFILE_CHANGED`, `CATALOG_CHANGED`, `DEVICE_CHANGED`, `CONCURRENT_UPDATE`. |
| 413 / 415 / 500 | `PAYLOAD_TOO_LARGE` / `UNSUPPORTED_MEDIA_TYPE` / `INTERNAL_ERROR`. |

## 17. Giao diện và yêu cầu phi chức năng

| Màn hình | Đường dẫn và chức năng |
|---|---|
| Tài khoản | `/login`, `/register`, `/profile`. Nhập dữ liệu, xem lỗi và cập nhật liên hệ. |
| KH | `/customer/devices`, `/customer/requests`, `/customer/requests/{id}`. Quản lý thiết bị và phiếu của mình. |
| KTV | `/tech/dashboard`, `/tech/devices`, `/tech/categories`, `/tech/requests`, `/tech/requests/{id}`. Thống kê, tra cứu, quản lý danh mục và xử lý phiếu. |

| Mã | Yêu cầu đo được |
|---|---|
| NFR-01 | Bản triển khai dùng React cho giao diện, Spring Boot xử lý REST và nghiệp vụ, PostgreSQL lưu dữ liệu. Trình duyệt trao đổi với backend qua API. |
| NFR-02 | Server áp dụng vai trò và quyền sở hữu trên từng thao tác. Mật khẩu được băm, phản hồi tài khoản loại bỏ hash, lỗi máy chủ không trả stack trace. |
| NFR-03 | JWT mặc định hết hạn sau 24 giờ và có thể cấu hình. Đăng xuất thu hồi token hiện tại. Sau khi khởi động lại, token đã thu hồi vẫn bị từ chối. |
| NFR-04 | Màn hình tải, trống, lỗi và thành công có phản hồi phân biệt. Đảm bảo thao tác chính, trường lỗi, điều hướng và hộp xác nhận dùng được trên 1440 × 900 và 390 × 844. |
| NFR-05 | Hộp thoại hỗ trợ bàn phím, khóa cuộn nền khi mở và hạn chế hiệu ứng theo thiết lập giảm chuyển động của người dùng. |
| NFR-06 | Đầu vào sai bị từ chối kèm lý do. Dữ liệu cũ do chuyển trang hoặc đổi bộ lọc không ghi đè kết quả truy vấn hiện hành. |
| NFR-07 | Phiếu, nhật ký, metadata và tệp phải còn truy cập đúng quyền sau khởi động lại với cùng cơ sở dữ liệu và thư mục lưu. |

## 18. Tiêu chí nghiệm thu

| Mã | Cho trước | Khi | Kết quả cần đạt |
|---|---|---|---|
| AC-01 | Email chưa tồn tại | Đăng ký hợp lệ, sau đó đăng ký lại cùng email | Lần đầu 201 với vai trò KH. Lần hai 409. |
| AC-02 | Phiên đang hoạt động | Đăng xuất rồi gọi API hồ sơ bằng token cũ | Đăng xuất 200. API cần xác thực trả 401. |
| AC-03 | Hai tab cùng đọc hồ sơ hoặc danh mục | Một tab lưu trước, tab còn lại gửi bản đã đọc cũ | Bản sau 409. Người dùng tải lại và thấy bản vừa lưu. |
| AC-04 | Thiết bị chưa có phiếu | Thay ngày mua ở chế độ gợi ý rồi thử serial đã dùng | Hạn gợi ý đúng tháng. Serial trùng trả 409. |
| AC-05 | Hai tab sửa một thiết bị | Tab A đổi model, tab B gửi tên từ bản cũ | Tab B nhận 409. Sau tải lại và lưu tên, model mới vẫn giữ. |
| AC-06 | Thiết bị thuộc KH và chưa có phiếu mở | Gửi hai yêu cầu đồng thời | Tạo đúng một phiếu PENDING và một mốc khởi tạo. |
| AC-07 | Một ảnh PNG hợp lệ tên dài và một video thiếu dữ liệu | Gửi riêng hai lượt | Ảnh được lưu với đuôi đúng. Video trả lỗi, lượt đó không tạo phiếu. |
| AC-08 | Phiếu PENDING, thiết bị đã hết hạn | Chọn IN_WARRANTY rồi sửa về OUT_OF_WARRANTY và gửi báo giá hợp lệ | Lần đầu bị từ chối. Sau sửa chuyển QUOTED và lưu đúng chi phí. |
| AC-09 | Hai phiếu đã báo giá | KH đồng ý một phiếu và từ chối phiếu kia | Lần lượt IN_PROGRESS và CANCELLED. Chỉ chi phí phiếu đồng ý được cộng. |
| AC-10 | Phiếu IN_PROGRESS | Gửi bàn giao ngay rồi thao tác đúng thứ tự | Bàn giao sớm bị từ chối. Sửa xong và bàn giao ghi đúng hai mốc. |
| AC-11 | API thống kê tháng hoạt động, API phiếu chờ lỗi | KTV mở tổng quan rồi thử lại danh sách | Biểu đồ vẫn hiện. Thử lại chỉ tải phần phiếu chờ. |
| AC-12 | Có hai KH và một KTV | Mỗi vai trò truy cập phiếu và tệp theo phạm vi của mình | Chủ phiếu và KTV mở được. KH khác nhận 403. |
| AC-13 | Một truy vấn danh sách đang tải hoặc trả lỗi | Người dùng áp dụng bộ lọc khác | Không hiện tổng và phân trang cũ. Truy vấn hợp lệ hiển thị kết quả hiện hành. |

## 19. Truy vết và nguồn đối chiếu

| Yêu cầu đề 16 | Yêu cầu hệ thống | Nghiệm thu chính |
|---|---|---|
| Tài khoản, hồ sơ, phân quyền | FR-01–04, NFR-02–03 | AC-01–03, AC-12 |
| Hãng, loại thiết bị và bảo hành tham khảo | FR-05–06, BR-07, BR-14 | AC-03–04 |
| Đăng ký và quản lý thiết bị | FR-07–08, BR-08 | AC-04–06 |
| Gửi yêu cầu và xem lịch sử | FR-09–10, FR-17 | AC-06–07, AC-12 |
| Tiếp nhận, báo giá, quyết định của khách | FR-11–12 | AC-08–09 |
| Theo dõi sửa chữa và bàn giao | FR-13, FR-16 | AC-09–10 |
| Tra cứu và thống kê | FR-14–15, FR-18 | AC-11, AC-13 |

### Nguồn đối chiếu

- Đề 16 và tiêu chí thực hiện học phần do nhóm cung cấp. Cách trình bày sự kiện, điều kiện kích hoạt, tác động lên giao diện và dữ liệu, ngoại lệ và hướng xử lý tham khảo mục 3.1 trong tài liệu SRS-WEBSITE-RETUDY-01-TruyCap-TaiKhoan.
- Mã nguồn tại commit `8f59720`. Controller và DTO xác định hợp đồng API. Service và repository xác định quy tắc ghi dữ liệu, quyền, thời điểm và thống kê.
- [Thiết kế hệ thống](SYSTEM_DESIGN.md) mô tả ERD, kiến trúc và sequence diagram. [Ghi chú rà soát](REVIEW_FINDINGS.md) ghi các lỗi đã sửa. [Báo cáo API](api-verification.json) lưu kết quả từng ca của lần chạy tương ứng.

### Hồ sơ nộp học phần

Báo cáo học phần khoảng 20–25 trang soạn bằng Word và nộp PDF. Báo cáo ghi thông tin thành viên, phân công, thiết kế, triển khai, kết quả và kiểm thử. SRS cung cấp phần yêu cầu và nghiệm thu để nhóm sử dụng trong báo cáo và chuẩn bị mở rộng tại phòng thi.

## 20.1. UC-01 · Đăng ký tài khoản khách hàng

**Tác nhân, điều kiện bắt đầu.** Khách chưa có tài khoản mở /register để đăng ký thiết bị. Cần một email chưa được sử dụng.

**Yêu cầu liên quan.** FR-01. **Nghiệm thu.** AC-01, AC-14–15.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Mở form đăng ký. | Hiển thị họ tên, email, điện thoại, địa chỉ, mật khẩu và ô xác nhận. Địa chỉ là tùy chọn. |
| 2 | Điền thông tin và chọn tạo tài khoản. | Form kiểm tra dữ liệu và hai lần nhập mật khẩu. Gửi các trường nghiệp vụ đến POST /api/auth/register. |
| 3 | Chờ kết quả. | Máy chủ chuẩn hóa email, kiểm tra trùng và giới hạn mật khẩu, băm bằng BCrypt, lưu users với vai trò CUSTOMER. |
| 4 | Hoàn tất đăng ký. | API trả 201 kèm tài khoản và token. Trình duyệt nhận phiên và mở danh sách thiết bị. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 1 | Đã có tài khoản. | Chọn liên kết đăng nhập. Kết thúc UC này và chuyển sang UC-02. |
| E1 | 2 | Xác nhận mật khẩu khác mật khẩu, thiếu họ tên hoặc sai định dạng điện thoại. | Form chỉ trường cần sửa. Chưa gửi yêu cầu. Quay lại bước 2. |
| E2 | 3 | Email đã tồn tại, kể cả khác hoa thường. | 409 EMAIL_EXISTS. Không tạo tài khoản mới. Đổi email ở bước 2 hoặc chuyển sang UC-02. |
| E3 | 3 | Mật khẩu vượt 72 byte UTF-8 dù có thể đủ số ký tự trên form. | Form báo lỗi độ dài theo byte. Nếu gửi trực tiếp, API trả 400 ở password. Nhập mật khẩu ngắn hơn rồi thực hiện lại bước 2. |

**Hậu điều kiện.** Tài khoản mới có thể dùng ngay. Email và vai trò trong hồ sơ là dữ liệu do máy chủ trả về.

## 20.2. UC-02 · Đăng nhập và khôi phục phiên

**Tác nhân, điều kiện bắt đầu.** KH hoặc KTV có tài khoản đang hoạt động. Bắt đầu tại /login hoặc khi mở lại trang yêu cầu đăng nhập.

**Yêu cầu liên quan.** FR-02. **Nghiệm thu.** AC-17.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Nhập email và mật khẩu. | Form chuẩn hóa email. Nút hiện/ẩn mật khẩu chỉ đổi cách hiển thị trên màn hình. |
| 2 | Chọn Đăng nhập. | Form hiển thị trạng thái đang xử lý và chặn gửi lặp. POST /api/auth/login xác thực tài khoản. |
| 3 | Nhận phiên. | API trả 200, Bearer token và hồ sơ. Ứng dụng lưu phiên đang sử dụng. |
| 4 | Vào khu vực làm việc. | KH đến /customer/devices. KTV đến /tech/dashboard. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 1 | Mở lại trang và còn token. | Gọi GET /api/users/me. Nếu hợp lệ, dùng hồ sơ máy chủ và tiếp tục trên trang được phép. Kết thúc việc khôi phục. |
| E1 | 2 | Email sai định dạng hoặc bỏ trống mật khẩu. | Hiển thị lỗi cạnh trường tương ứng. Quay lại bước 1. |
| E2 | 2 | Sai thông tin đăng nhập. | 401 INVALID_CREDENTIALS. Form hiện lý do chung, mở lại nút gửi. Nhập lại ở bước 1. |
| E3 | 1 | Khôi phục ở A1 nhận 401 hoặc lỗi mạng. | Với 401, kết thúc phiên cũ và đăng nhập lại từ bước 1. Với lỗi mạng, trang bảo vệ cho thử đọc lại hồ sơ hoặc về đăng nhập. |

**Hậu điều kiện.** Phiên hợp lệ mở đúng chức năng theo vai trò. Mỗi API bảo vệ vẫn kiểm tra danh tính người gọi.

## 20.3. UC-03 · Đăng xuất

**Tác nhân, điều kiện bắt đầu.** KH hoặc KTV đang dùng ứng dụng chọn Đăng xuất ở thanh điều hướng.

**Yêu cầu liên quan.** FR-03. **Nghiệm thu.** AC-02, AC-16.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Chọn Đăng xuất. | Nút chuyển sang trạng thái đang xử lý. Ứng dụng gửi POST /api/auth/logout kèm token của phiên hiện hành. |
| 2 | Chờ máy chủ xác nhận. | Máy chủ đưa dấu băm token vào revoked_tokens cùng thời điểm hết hạn. Các yêu cầu bảo vệ sau đó từ token này bị từ chối. |
| 3 | Nhận phản hồi. | Nếu vẫn là phiên vừa yêu cầu đăng xuất, trình duyệt xóa token và hồ sơ cục bộ. Giao diện quay về /login. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 3 | Có tab khác cùng trình duyệt đang dùng phiên này. | Tab nhận sự kiện thay đổi vùng lưu trữ và trở về đăng nhập. Kết thúc trên cả hai tab. |
| E1 | 2 | Token đã hết hạn hoặc đã bị thu hồi. | 401. Trình duyệt xử lý phiên cũ là đã hết hiệu lực. Người dùng đăng nhập lại ở UC-02. |
| E2 | 2 | Mất kết nối trước khi nhận được xác nhận. | Hiển thị lỗi kết nối và mở lại nút. Thử lại từ bước 1. Nếu máy chủ đã thu hồi token, áp dụng E1. |

**Hậu điều kiện.** Token cũ không còn dùng được cho dữ liệu cá nhân sau khi thu hồi. Người dùng có thể bắt đầu phiên mới.

## 21.1. UC-04 · Xem và cập nhật hồ sơ liên hệ

**Tác nhân, điều kiện bắt đầu.** KH hoặc KTV đã đăng nhập mở /profile để thay đổi thông tin liên hệ của chính mình.

**Yêu cầu liên quan.** FR-04. **Nghiệm thu.** AC-03, AC-18.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Mở hồ sơ. | Hiển thị email, vai trò, họ tên, điện thoại, địa chỉ và thời điểm tạo. Form dùng updatedAt của bản đã đọc. |
| 2 | Sửa thông tin liên hệ. | Cho sửa họ tên, số điện thoại và địa chỉ. Kiểm tra họ tên 2–100 ký tự, điện thoại 9–15 chữ số và địa chỉ tối đa 500 ký tự. |
| 3 | Chọn lưu. | PUT /api/users/me gửi ba trường liên hệ và expectedUpdatedAt. Máy chủ xác định tài khoản theo phiên và so mốc cập nhật. |
| 4 | Nhận hồ sơ đã lưu. | Giao diện dùng dữ liệu trả về để cập nhật hồ sơ trong phiên, hiển thị xác nhận và dùng mốc mới cho lần sửa sau. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 2 | Muốn bỏ chỉnh sửa trước khi lưu. | Chọn khôi phục để đưa form về bản đang lưu trong phiên. Trở lại bước 2. |
| E1 | 2 | Họ tên trống hoặc điện thoại sai. | Hiển thị lỗi tại trường, người dùng sửa ngay ở bước 2. |
| E2 | 3 | Một tab khác vừa lưu hồ sơ. | 409 PROFILE_CHANGED. Giữ bản nháp và chặn lưu tiếp. Chọn tải bản mới nhất, đọc thay đổi rồi nhập lại từ bước 2. |
| E3 | 3 | Tải lại sau E2 thất bại. | Hiện lý do trên form. Bản nháp vẫn còn. Thử tải hồ sơ lại trước khi lưu. |

**Hậu điều kiện.** Thông tin người dùng ở bảng users và hồ sơ hiển thị phản ánh lần lưu thành công gần nhất.

## 21.2. UC-05 · Quản lý hãng sản xuất

**Tác nhân, điều kiện bắt đầu.** KTV mở /tech/categories và chọn danh mục hãng để bổ sung hoặc duy trì tên hãng cho khách đăng ký thiết bị.

**Yêu cầu liên quan.** FR-05. **Nghiệm thu.** AC-03, AC-19.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Xem danh sách và chọn thêm hãng. | Giao diện tải danh mục và mở form tên hãng, mô tả. |
| 2 | Nhập tên và mô tả rồi lưu. | POST /api/brands kiểm tra tên bắt buộc, tối đa 100 ký tự và duy nhất sau khi chuẩn hóa. Mô tả tùy chọn, tối đa 2.000 ký tự. |
| 3 | Nhận kết quả. | API trả 201. Form đóng, danh sách tải lại và hiển thị hãng đã lưu. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 1 | Chọn sửa một hãng. | Mở bản hiện tại, sửa tên hoặc mô tả. PUT /api/brands/{id} gửi expectedVersion. Thành công trả 200 và tiếp tục bước 3. |
| A2 | 1 | Chọn xóa hãng. | Hiển thị tên hãng để xác nhận. Hủy thì dừng. Đồng ý gửi DELETE theo ID. Nếu chưa có thiết bị liên kết, xóa và tải lại danh sách. |
| E1 | 2 | Tên trùng với hãng khác khi tạo hoặc sửa. | 409 NAME_EXISTS. Giữ form để KTV đổi tên ở bước 2. |
| E2 | 1 | Bản sửa ở A1 đã cũ hoặc hãng vừa bị xóa. | 409 CATALOG_CHANGED/CONCURRENT_UPDATE hoặc 404. Chọn tải lại. Nếu còn hãng, sửa trên bản mới. Nếu đã mất, đóng form và về danh sách. |
| E3 | 1 | Xóa ở A2 khi có thiết bị dùng hãng. | 409 RESOURCE_IN_USE. Hiển thị lý do, giữ hãng cùng liên kết. Kết thúc thao tác xóa. |

**Hậu điều kiện.** Hãng được cập nhật theo đúng ID. Các thiết bị đang liên kết đọc tên hãng hiện hành.

## 21.3. UC-06 · Quản lý loại và chính sách bảo hành tham khảo

**Tác nhân, điều kiện bắt đầu.** KTV mở danh mục loại thiết bị để cung cấp thời hạn gợi ý cho lần đăng ký thiết bị tiếp theo.

**Yêu cầu liên quan.** FR-06. **Nghiệm thu.** AC-03, AC-20–21.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Chọn thêm loại. | Form hiển thị tên, mô tả, số tháng tham khảo và ghi chú chính sách. Số tháng ban đầu là 12. |
| 2 | Điền thông tin rồi lưu. | POST /api/categories kiểm tra tên, số tháng nguyên từ 0 đến 120 và độ dài mô tả, ghi chú. Máy chủ lưu device_categories. |
| 3 | Nhận kết quả. | Form đóng, danh sách được tải lại. Khi KH chọn loại này trên form thiết bị, hệ thống dùng số tháng đã lưu để tính hạn gợi ý. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 1 | Sửa chính sách của loại đang có. | Chọn loại, sửa số tháng hoặc ghi chú. PUT theo ID và expectedVersion. Nếu thành công, tiếp tục bước 3. Các hạn đã lưu trên thiết bị vẫn có hiệu lực. |
| A2 | 1 | Xóa loại chưa sử dụng. | Xác nhận theo tên. Hủy để quay lại danh sách hoặc đồng ý để DELETE loại và tải lại danh sách. |
| E1 | 2 | Số tháng là 121 hoặc tên đã trùng. | Số tháng ngoài giới hạn bị từ chối. Tên trùng nhận 409 NAME_EXISTS. Chỉnh trường tương ứng rồi gửi lại ở bước 2. |
| E2 | 1 | Có cập nhật đồng thời hoặc bản ghi A1 đã mất. | Thông báo xung đột hoặc 404. Tải lại trước khi sửa tiếp. Nếu loại đã mất, đóng form và quay lại bước 1. |
| E3 | 1 | Loại ở A2 đang được thiết bị sử dụng. | 409 RESOURCE_IN_USE. Máy chủ giữ liên kết. KTV quay lại danh sách. |

**Hậu điều kiện.** Danh mục cung cấp gợi ý cho KH. Kết luận bảo hành của từng lần sửa do KTV xác định ở UC-12.

## 22.1. UC-07 · Đăng ký thiết bị của khách hàng

**Tác nhân, điều kiện bắt đầu.** KH đã đăng nhập, có hãng và loại để lựa chọn. Bắt đầu từ Thiết bị của tôi.

**Yêu cầu liên quan.** FR-07. **Nghiệm thu.** AC-04, AC-22–24.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Mở form thêm thiết bị. | Hiển thị hãng, loại, tên thiết bị, model, serial, ngày mua và ngày hết hạn. Ngày mua ban đầu là ngày hiện tại theo giờ Việt Nam. |
| 2 | Chọn loại và ngày mua. | Form cộng số tháng tham khảo. Nếu thiếu ngày tương ứng trong tháng đích thì lấy ngày cuối tháng. Loại 0 tháng giữ nguyên ngày mua. |
| 3 | Nhập tên, model, serial và lưu. | POST /api/devices xác định chủ sở hữu từ phiên. Máy chủ kiểm tra danh mục, ngày và serial chuẩn hóa viết hoa trên toàn hệ thống. |
| 4 | Nhận kết quả. | API trả 201. Danh sách cá nhân hiển thị thiết bị, serial và hạn đã lưu. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 2 | Giấy bảo hành ghi hạn khác gợi ý. | KH nhập ngày thực tế, tiếp tục bước 3. Có thể chọn lại chức năng gợi ý nếu muốn dùng thời hạn của loại. |
| E1 | 3 | Ngày mua sau hôm nay hoặc ngày hết hạn trước ngày mua. | Hiển thị lý do. Quay về bước 2 để sửa ngày, chưa tạo thiết bị. |
| E2 | 3 | Serial đã được một KH khác đăng ký. | 409 SERIAL_EXISTS. Giữ nguyên chủ sở hữu thiết bị hiện có. Đối chiếu serial và sửa tại bước 3. |
| E3 | 3 | Hãng hoặc loại đã bị xóa sau khi mở form. | Máy chủ trả 404. Tải lại danh mục, chọn mục còn hiệu lực rồi tiếp tục từ bước 2. |

**Hậu điều kiện.** Thiết bị được gắn với một KH, một hãng và một loại. Thiết bị chưa có phiếu sẵn sàng cho UC-09.

## 22.2. UC-08 · Tra cứu, sửa hoặc xóa thiết bị cá nhân

**Tác nhân, điều kiện bắt đầu.** KH muốn sửa thông tin đăng ký hoặc xóa thiết bị của mình. Thiết bị chỉ được thay đổi khi chưa từng có phiếu.

**Yêu cầu liên quan.** FR-08. **Nghiệm thu.** AC-05, AC-25.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Mở Thiết bị của tôi. | GET /api/devices/my trả các thiết bị của KH, hasRequests và mã phiếu mở nếu có. KH tìm theo tên, model, serial hoặc hãng. |
| 2 | Chọn sửa và điều chỉnh thông tin. | Form dùng ngày hết hạn đã lưu. Khi lưu, PUT /api/devices/{id} gửi dữ liệu hiện tại cùng expectedVersion. |
| 3 | Nhận kết quả. | Máy chủ kiểm tra chủ sở hữu, lịch sử và phiên bản. Nếu hợp lệ, cập nhật thiết bị và tải lại danh sách. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 1 | Muốn xóa một thiết bị chưa có lịch sử. | Chọn xóa, đối chiếu tên và serial. Hủy để về danh sách hoặc xác nhận DELETE. Thành công thì mục biến mất. |
| A2 | 1 | Chọn gửi sửa chữa từ thẻ thiết bị. | Nếu chưa có phiếu mở, chuyển sang UC-09 với thiết bị tương ứng. Có phiếu mở thì thẻ hiển thị mã và khóa thao tác gửi. |
| E1 | 3 | Phiếu đầu tiên vừa được tạo ở tab khác. | 409 DEVICE_HAS_HISTORY cho sửa hoặc xóa. Tải lại danh sách. Thiết bị chuyển sang chỉ xem. |
| E2 | 3 | Phiên bản cũ hoặc ID vừa bị xóa. | 409 DEVICE_CHANGED/CONCURRENT_UPDATE hoặc 404. Tải bản mới trước khi sửa tiếp. Bản đã mất đóng form. Tải lỗi thì giữ bản nháp để thử lại. |
| E3 | 3 | ID thuộc về KH khác hoặc serial sửa bị trùng. | Sai chủ trả 403, dừng thao tác. Serial trùng trả 409 SERIAL_EXISTS, quay lại bước 2 để sửa. |

**Hậu điều kiện.** Thiết bị đã có phiếu kết thúc vẫn giữ lịch sử đăng ký. KH có thể mở lượt sửa mới khi không còn phiếu đang mở.

## 23.1. UC-09 · Gửi yêu cầu sửa chữa kèm bằng chứng

**Tác nhân, điều kiện bắt đầu.** KH có thiết bị của mình đang đủ điều kiện gửi yêu cầu. Bắt đầu từ danh sách phiếu hoặc từ thẻ thiết bị.

**Yêu cầu liên quan.** FR-09, FR-16, FR-17. **Nghiệm thu.** AC-06–07, AC-26–28.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Chọn Gửi yêu cầu mới và chọn thiết bị. | Form cho thấy thiết bị nào đã có phiếu mở. Mức độ mặc định là MEDIUM. |
| 2 | Mô tả lỗi, chọn mức độ và đính kèm nếu cần. | Kiểm tra mô tả 10–5.000 ký tự, mức độ hợp lệ và giới hạn tệp ở FR-17. Khi có tệp, giao diện hiển thị tiến độ tải lên. |
| 3 | Gửi yêu cầu. | Máy chủ khóa thiết bị, kiểm tra chủ sở hữu và phiếu đang mở. Ghi phiếu, mốc PENDING đầu tiên, metadata và nội dung tệp trong quy trình tạo phiếu. |
| 4 | Nhận mã phiếu. | API trả 201 với requestCode và trạng thái NOT_QUOTED của báo giá. Form đóng. Danh sách phiếu và thiết bị được cập nhật. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 2 | KH chỉ nhập mô tả, không chọn tệp. | Gửi JSON. Nếu có tệp thì gửi multipart với phần request và các phần files. Cả hai tiếp tục bước 3. |
| E1 | 3 | Thiết bị vừa có phiếu mở hoặc ID vừa bị xóa. | 409 OPEN_REQUEST_EXISTS hoặc 404. Form tải lại thiết bị và phiếu, hiển thị lý do. KH kiểm tra lựa chọn rồi quay lại bước 1. |
| E2 | 2 | Tệp rỗng, sai định dạng, quá số lượng hoặc kích thước. | Loại tệp lỗi hoặc giảm dung lượng và gửi lại. Lỗi nghiệp vụ trả 400, vượt giới hạn multipart máy chủ có thể trả 413. Không tạo phiếu một phần. |
| E3 | 3 | Sai chủ sở hữu hoặc việc ghi tệp thất bại. | Sai chủ nhận 403 và dừng. Nếu lỗi ghi, giao dịch tạo phiếu được hoàn tác, tệp đã ghi được dọn. Sau khi khắc phục, bắt đầu lại từ bước 1. |

**Hậu điều kiện.** Thiết bị có một phiếu mở với mã duy nhất. KH có thể theo dõi lịch sử ở UC-11.

## 23.2. UC-10 · Xem và tải ảnh, video của phiếu

**Tác nhân, điều kiện bắt đầu.** KH chủ phiếu hoặc KTV mở chi tiết để xem hiện tượng hỏng qua tệp mà KH đã gửi.

**Yêu cầu liên quan.** FR-10, FR-17. **Nghiệm thu.** AC-07, AC-12, AC-29.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Mở phần Ảnh & video đính kèm. | Ứng dụng yêu cầu danh sách metadata theo ID phiếu. Máy chủ kiểm tra người gọi trước khi trả tên, loại và kích thước. |
| 2 | Xem tệp đã chọn. | Ảnh được tải để xem trước. Với video, người dùng chọn Xem video. API đọc nội dung theo cặp ID phiếu và ID tệp. |
| 3 | Kiểm tra nội dung. | Giao diện cho phóng to ảnh hoặc phát video. Khi đã tải được nội dung, liên kết tải xuống dùng tên tệp của KH. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 1 | Danh sách tệp rỗng. | Hiển thị phiếu chưa có ảnh hoặc video. Người dùng tiếp tục đọc chẩn đoán ở UC-11. |
| A2 | 3 | Muốn giữ bản sao tại máy. | Chọn Tải xuống. Kết thúc sau khi trình duyệt nhận tệp. |
| E1 | 1 | Phiếu thuộc KH khác. | API từ chối 403. Không hiển thị danh sách hoặc nội dung. Quay lại danh sách phiếu cá nhân. |
| E2 | 2 | ID tệp không thuộc phiếu hoặc nội dung đã mất trên máy chủ. | 404. Hiển thị lý do ở tệp đang xem. Người dùng có thể tải lại hoặc quay về chi tiết. |
| E3 | 3 | Trình duyệt không phát được tệp đã tải. | Báo lỗi xem trước. Thử tải lại hoặc tải bản gốc để xem bằng ứng dụng phù hợp. |

**Hậu điều kiện.** Quá trình xem hoặc tải tệp chỉ đọc dữ liệu. Tiến độ phiếu và nhật ký vẫn phản ánh lần xử lý nghiệp vụ gần nhất.

## 24.1. UC-11 · Xem phiếu và lịch sử xử lý

**Tác nhân, điều kiện bắt đầu.** KH muốn theo dõi một lần sửa của mình hoặc KTV cần thông tin trước khi tiếp nhận phiếu.

**Yêu cầu liên quan.** FR-10, FR-16. **Nghiệm thu.** AC-12, AC-33, AC-41.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Chọn phiếu từ danh sách. | KH dùng danh sách cá nhân, có thể lọc trạng thái. KTV chọn phiếu từ hàng chờ hoặc danh sách tra cứu. Mã trên dòng dùng để đối chiếu. |
| 2 | Mở chi tiết. | GET /api/repair-requests/{id} kiểm tra danh tính và quyền sở hữu đối với KH. Trang chờ dữ liệu của đúng ID đang mở. |
| 3 | Đọc kết quả. | Hiển thị thiết bị, mô tả, mức độ, dữ liệu báo giá hiện có và các mốc kèm người thực hiện, ghi chú, thời điểm. |
| 4 | Chọn hành động theo trạng thái. | KTV có thể lập báo giá, sửa xong hoặc bàn giao khi đủ điều kiện. KH được phản hồi khi phiếu đang chờ duyệt. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 1 | Bộ lọc cá nhân chưa có phiếu phù hợp. | Hiển thị danh sách trống. Đổi bộ lọc để tiếp tục bước 1. |
| A2 | 3 | Phiếu còn PENDING hoặc người dùng chỉ muốn xem bằng chứng. | Phiếu PENDING hiển thị chờ kiểm tra. Mở phần tệp theo UC-10 hoặc kết thúc việc xem. |
| E1 | 2 | ID không tồn tại hoặc KH mở phiếu của người khác. | 404 nếu không tìm thấy, 403 nếu sai chủ. Hiện lỗi và trở lại danh sách được phép. |
| E2 | 2 | Chuyển từ phiếu A sang B khi dữ liệu A còn đang tải. | Trang B khởi tạo lại theo ID. Chỉ cho thao tác khi có chi tiết B. Tiếp tục bước 3 với mã B. |
| E3 | 2 | Không tải được chi tiết. | Hiển thị lỗi tải. Mở lại đúng mã phiếu trước khi thực hiện báo giá hoặc phản hồi. |

**Hậu điều kiện.** Lịch sử trên trang chi tiết được sắp theo thời gian, sau đó theo ID. Việc đọc phiếu không sinh thêm mốc.

## 24.2. UC-12 · Tiếp nhận, kiểm tra và lập báo giá

**Tác nhân, điều kiện bắt đầu.** KTV mở đúng phiếu PENDING, kiểm tra model, serial và hiện tượng KH mô tả trước khi công bố chi phí.

**Yêu cầu liên quan.** FR-11, FR-16. **Nghiệm thu.** AC-08, AC-30–33.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Đối chiếu thiết bị và hạn đã đăng ký. | Trang hiển thị tình trạng còn hạn theo ngày hiện tại ở Việt Nam và gợi ý kết luận ban đầu. |
| 2 | Nhập kết quả kiểm tra, nguyên nhân, kết luận và chi phí. | Ghi chú là tùy chọn. Chi phí bắt buộc, có thể bằng 0. Thay đổi quyết định bảo hành giữ số tiền KTV đã nhập. |
| 3 | Gửi báo giá. | PUT /api/repair-requests/{id}/quote khóa phiếu, xác nhận còn PENDING và kiểm tra hạn. Ghi KTV phụ trách, chẩn đoán, chi phí và kết luận. |
| 4 | Đọc kết quả đã công bố. | Phiếu chuyển QUOTED, báo giá PENDING_APPROVAL. Nhật ký thêm một mốc. KH thấy báo giá và có thể thực hiện UC-13. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 2 | Thiết bị còn hạn nhưng nguyên nhân ngoài phạm vi bảo hành. | KTV chọn OUT_OF_WARRANTY, ghi rõ nguyên nhân và chi phí rồi tiếp tục bước 3. |
| E1 | 2 | Thiếu kết quả, nguyên nhân, chi phí hoặc nhập số âm. | Form hoặc API báo trường cần sửa. Trở lại bước 2. Phiếu chưa được báo giá. |
| E2 | 3 | Kết luận IN_WARRANTY khi ngày hết hạn đã qua. | 400 VALIDATION_ERROR ở warrantyStatus. Kiểm tra ngày và điều chỉnh kết luận tại bước 2. |
| E3 | 3 | KTV khác đã gửi báo giá hoặc phiếu đã đi xa hơn. | Đang QUOTED trả 409 CONCURRENT_UPDATE. Trạng thái khác PENDING/QUOTED trả 400 INVALID_STATE. Tải lại chi tiết và dừng gửi báo giá. |

**Hậu điều kiện.** Chỉ một báo giá được công bố cho lượt sửa. Thời hạn đăng ký và kết luận thực tế đều có thể đối chiếu trên phiếu.

## 25.1. UC-13 · Đồng ý hoặc từ chối báo giá

**Tác nhân, điều kiện bắt đầu.** KH chủ phiếu mở một phiếu QUOTED có báo giá PENDING_APPROVAL.

**Yêu cầu liên quan.** FR-12, FR-16. **Nghiệm thu.** AC-09, AC-34–35.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Đọc báo giá. | Chi tiết hiển thị kết quả kiểm tra, nguyên nhân, kết luận bảo hành và số tiền. KH có thể ghi thêm lý do hoặc yêu cầu. |
| 2 | Chọn đồng ý. | Hộp xác nhận hiển thị mã phiếu, chi phí và quyết định để KH đối chiếu. |
| 3 | Xác nhận gửi quyết định. | PATCH /api/repair-requests/{id}/quote-response gửi ACCEPT và ghi chú. Máy chủ kiểm tra chủ phiếu cùng trạng thái hiện tại dưới khóa. |
| 4 | Nhận kết quả. | Phiếu chuyển IN_PROGRESS và báo giá ACCEPTED. Ghi mốc cùng người thực hiện. Chi phí được cộng vào thống kê chấp thuận. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 2 | Chọn từ chối. | Hộp xác nhận ghi rõ từ chối. Nếu xác nhận, bước 3 gửi REJECT. Phiếu kết thúc ở CANCELLED, báo giá REJECTED. Giữ lịch sử và cho mở lượt mới. |
| A2 | 2 | Đóng hộp xác nhận. | Quay về chi tiết ở bước 1. Không gửi quyết định, giữ nguyên báo giá chờ duyệt. |
| E1 | 3 | Một tab đã gửi quyết định trước. | 400 INVALID_STATE. Tải lại chi tiết để xem quyết định đã lưu. Dừng thao tác, không tạo mốc thứ hai. |
| E2 | 3 | Người gửi không phải chủ phiếu. | 403. Không lưu quyết định. Quay lại danh sách phiếu của tài khoản đang dùng. |
| E3 | 3 | Ghi chú vượt 2.000 ký tự hoặc action không hợp lệ. | Dữ liệu bị từ chối. Rút ngắn ghi chú và chọn lại hành động hợp lệ từ bước 2. |

**Hậu điều kiện.** Quyết định cuối cùng, chi phí đã báo và ghi chú còn được xem lại kể cả khi KH từ chối.

## 25.2. UC-14 · Xác nhận sửa xong

**Tác nhân, điều kiện bắt đầu.** KTV đã hoàn tất sửa chữa cho phiếu IN_PROGRESS có báo giá được khách chấp thuận.

**Yêu cầu liên quan.** FR-13, FR-16. **Nghiệm thu.** AC-10, AC-36.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Mở đúng phiếu đang sửa. | Trang chi tiết hiển thị mã phiếu và thao tác xác nhận sửa xong. |
| 2 | Nhập ghi chú kết quả. | KTV mô tả công việc đã làm hoặc kết quả kiểm tra. Form yêu cầu 3–2.000 ký tự sau khi bỏ khoảng trắng hai đầu. |
| 3 | Xác nhận sửa xong. | PATCH /api/repair-requests/{id}/status gửi COMPLETED và ghi chú. Máy chủ kiểm tra trạng thái dưới khóa. |
| 4 | Đọc mốc mới. | Máy chủ lưu COMPLETED, đặt completedAt và ghi nhật ký. Form trả về ghi chú trống cho bước bàn giao. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 2 | Chưa thể xác nhận kết quả. | Rời form trước khi gửi. Phiếu tiếp tục IN_PROGRESS. Khi sửa xong, mở lại ở bước 1. |
| E1 | 2 | Ghi chú là khoảng trắng hoặc chỉ có hai ký tự. | Hiển thị lý do. Bổ sung ghi chú rồi thực hiện lại bước 2. |
| E2 | 3 | Phiếu đã đổi trạng thái ở tab khác hoặc cố bỏ qua bước duyệt giá. | 400 INVALID_STATE. Tải lại và xem mốc hiện hành. Không ghi đè completedAt. |
| E3 | 3 | KH gửi thao tác dành cho KTV. | 403. Phiếu và lịch sử giữ nguyên. KH quay lại chế độ xem. |

**Hậu điều kiện.** Phiếu được tính vào số hoàn thành. Thiết bị vẫn có phiếu đang mở cho đến khi thực hiện UC-15.

## 25.3. UC-15 · Bàn giao thiết bị

**Tác nhân, điều kiện bắt đầu.** KTV đã trả máy cho KH và ghi nhận bàn giao trên phiếu COMPLETED.

**Yêu cầu liên quan.** FR-13, FR-16. **Nghiệm thu.** AC-10, AC-25, AC-37.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Đối chiếu mã phiếu, thiết bị và mốc sửa xong. | Chi tiết cho thấy completedAt và thao tác bàn giao. Ô ghi chú dành cho lần bàn giao bắt đầu trống. |
| 2 | Nhập ghi chú bàn giao. | KTV ghi kết quả giao nhận thực tế, từ 3 đến 2.000 ký tự. |
| 3 | Xác nhận bàn giao. | PATCH /api/repair-requests/{id}/status gửi DELIVERED. Máy chủ kiểm tra phiếu đang COMPLETED rồi ghi trạng thái và mốc lịch sử. |
| 4 | Đọc kết quả. | Chi tiết hiện đã bàn giao và tên người thực hiện. KH có thể mở phiếu mới trên cùng thiết bị. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 3 | KTV bàn giao khác người đã lập báo giá. | Ghi người thực hiện bàn giao ở nhật ký. Giữ KTV đã gán từ bước báo giá. Tiếp tục bước 4. |
| E1 | 2 | Thiếu ghi chú hoặc ghi chú không đạt độ dài. | Báo lỗi note. Nhập lại ở bước 2 trước khi gửi. |
| E2 | 3 | Phiếu vẫn IN_PROGRESS hoặc đã DELIVERED. | 400 INVALID_STATE. Tải lại. Nếu đang sửa, hoàn tất UC-14 trước. Nếu đã bàn giao, dừng để tránh ghi trùng. |

**Hậu điều kiện.** Thời điểm bàn giao nằm trong nhật ký DELIVERED. completedAt vẫn là lúc sửa xong và không tăng số phiếu hoàn thành lần thứ hai.

## 26.1. UC-16 · Tra cứu phiếu sửa chữa toàn hệ thống

**Tác nhân, điều kiện bắt đầu.** KTV mở /tech/requests để tìm phiếu theo biên nhận, thông tin khách hàng, loại thiết bị hoặc trạng thái.

**Yêu cầu liên quan.** FR-14. **Nghiệm thu.** AC-13, AC-38–39.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Nhập bộ lọc và áp dụng. | Gửi code, customerName, categoryId, status khi có giá trị. Bộ lọc mới bắt đầu từ trang đầu. |
| 2 | Đợi kết quả. | GET /api/repair-requests kết hợp các nhóm điều kiện. Từ khóa khách hàng tìm trong tên, điện thoại hoặc serial. Mã phiếu khớp một phần. |
| 3 | Đọc và chuyển trang. | Hiển thị kết quả hiện tại, tổng và phân trang. Sắp ngày tạo giảm dần, tiếp theo ID giảm dần. |
| 4 | Mở mã cần tra. | Đi đến UC-11 theo ID của dòng đã chọn. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 1 | Muốn xem tất cả phiếu hoặc không có dòng phù hợp. | Xóa bộ lọc để xem toàn hệ thống. Nếu kết quả rỗng, hiển thị trạng thái trống và cho đổi điều kiện ở bước 1. |
| A2 | 3 | Trang hiện tại vượt phạm vi vì dữ liệu thay đổi. | Giao diện lấy lại trang hợp lệ rồi tiếp tục bước 3. |
| E1 | 2 | Bộ lọc sai kiểu, page âm hoặc size ngoài 1–100. | API trả 400. Sửa tham số và quay về bước 1. Không dùng tổng của truy vấn cũ. |
| E2 | 2 | Lỗi mạng hoặc truy vấn cũ trả về sau truy vấn mới. | Nếu lỗi, hiển thị lý do và cho thử lại. Chỉ hiển thị dữ liệu của truy vấn đang áp dụng rồi tiếp tục bước 3. |

**Hậu điều kiện.** KTV có danh sách đúng theo bộ lọc. Thao tác tra cứu chỉ đọc phiếu.

## 26.2. UC-17 · Tra cứu hồ sơ thiết bị cho kỹ thuật viên

**Tác nhân, điều kiện bắt đầu.** KTV mở /tech/devices để tìm máy và đối chiếu chủ sở hữu, kể cả thiết bị chưa từng có phiếu.

**Yêu cầu liên quan.** FR-18. **Nghiệm thu.** AC-40.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Chọn tiêu chí. | Nhập một phần serial, mã KH hoặc chọn loại thiết bị. Bỏ trống tiêu chí nào thì bỏ qua tiêu chí đó. |
| 2 | Chọn tra cứu. | GET /api/devices gửi serialNumber, customerId, categoryId. Máy chủ kết hợp điều kiện, so ID chính xác và tìm serial không phân biệt hoa thường. |
| 3 | Đối chiếu kết quả. | Bảng hiển thị tên máy, hãng, loại, model, serial, chủ sở hữu, ngày mua và hạn bảo hành. Sắp theo ngày đăng ký gần nhất. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 1 | Muốn xem lại toàn bộ thiết bị. | Đặt lại bộ lọc. Tải danh sách và tiếp tục bước 3. |
| A2 | 3 | Không có thiết bị khớp. | Hiển thị trạng thái trống. Sửa serial hoặc bỏ bớt tiêu chí ở bước 1. |
| E1 | 2 | Mã KH hoặc loại không phải số nguyên dương, serial vượt 100 ký tự. | Từ chối dữ liệu. Sửa điều kiện ở bước 1 rồi tra lại. |
| E2 | 2 | Tải danh sách lỗi. | Hiển thị lý do và nút thử lại. Giữ điều kiện đang tra, thực hiện lại bước 2. |
| E3 | 2 | KH gọi chức năng tra cứu toàn hệ thống. | 403. Kết thúc tra cứu và dùng danh sách thiết bị của mình ở UC-08. |

**Hậu điều kiện.** Tra cứu phản ánh hồ sơ đã đăng ký. Mã thiết bị trên kết quả tra cứu độc lập với mã phiếu sửa chữa.

## 27.1. UC-18 · Xem tổng quan và báo cáo theo tháng

**Tác nhân, điều kiện bắt đầu.** KTV mở /tech/dashboard để theo dõi hàng chờ, số phiếu hoàn thành, thời gian xử lý và chi phí được KH chấp thuận.

**Yêu cầu liên quan.** FR-15. **Nghiệm thu.** AC-11, AC-42–45.

### Luồng chính

| Bước | Sự kiện của tác nhân | Xử lý hệ thống và kết quả |
|---|---|---|
| 1 | Mở trang Tổng quan. | Ứng dụng tải riêng tổng quan, danh sách tối đa 5 phiếu PENDING và báo cáo tháng của năm hiện tại ở Việt Nam. |
| 2 | Đọc các chỉ số. | Tổng quan tính trên toàn bộ phiếu. Số hoàn thành gồm COMPLETED và DELIVERED. Thời gian trung bình lấy đến completedAt. Chi phí chỉ cộng báo giá ACCEPTED. |
| 3 | Chọn năm báo cáo. | GET /api/statistics/monthly nhận year từ 2000 đến 2100. Nhóm theo tháng tạo phiếu tại Việt Nam và trả đủ 12 tháng. |
| 4 | Đọc biểu đồ hoặc mở bảng. | Mỗi tháng có tổng yêu cầu, số hoàn thành và chi phí được duyệt. Mở một mã trong hàng chờ để chuyển sang UC-11. |

### Luồng thay thế và ngoại lệ

| Nhánh | Tại bước | Điều kiện kích hoạt | Phản hồi và bước tiếp theo |
|---|---|---|---|
| A1 | 2 | Chưa có phiếu nào sửa xong. | Thời gian trung bình chưa có giá trị. Các chỉ số đếm và chi phí vẫn tính từ dữ liệu hiện có. Tiếp tục bước 3. |
| A2 | 3 | Năm được chọn không có phiếu. | Nhận đủ 12 dòng với các số đếm và chi phí bằng 0. Kết thúc hoặc đổi năm tại bước 3. |
| E1 | 1 | Tải tổng quan, hàng chờ hoặc báo cáo tháng thất bại. | Vùng bị lỗi hiện lý do và cho thử lại riêng. Các vùng tải thành công vẫn đọc được. |
| E2 | 3 | Năm gửi đến API ngoài khoảng hợp lệ. | 400 VALIDATION_ERROR ở year. Chọn năm hợp lệ rồi lặp lại bước 3. |
| E3 | 3 | Đổi năm trong lúc dữ liệu năm trước đang tải. | Chỉ hiển thị biểu đồ và bảng khớp năm hiện tại. Tiếp tục bước 4 khi dữ liệu về. |

**Hậu điều kiện.** Thống kê là kết quả đọc dữ liệu tại thời điểm truy vấn. Có thể đối soát các giá trị bằng bộ mẫu ở mục 27.2.

## 27.2. Đối soát thống kê theo dữ liệu mẫu

**Mục tiêu (FR-15).** KTV cần phân biệt số máy đã sửa xong, số máy đã được trả và phần chi phí khách đã đồng ý. Các con số dưới đây là bộ dữ liệu giả định để nghiệm thu. Mỗi dòng là một thiết bị riêng. Thời điểm tính theo giờ Việt Nam.

| Phiếu | Ngày giờ tạo | Trạng thái tại thời điểm xem | Chi phí và thời điểm sửa xong |
|---|---|---|---|
| A | 31/01 lúc 23 giờ | DELIVERED, ACCEPTED | 300.000 ₫. Sửa xong 01/02 lúc 05 giờ, sau đó bàn giao. |
| B | 01/02 lúc 08 giờ | COMPLETED, ACCEPTED | 200.000 ₫. Sửa xong 02/02 lúc 02 giờ. |
| C | 02/02 lúc 09 giờ | IN_PROGRESS, ACCEPTED | 100.000 ₫. Chưa sửa xong. |
| D | 03/02 lúc 09 giờ | CANCELLED, REJECTED | 400.000 ₫ đã bị từ chối. |
| E | 04/02 lúc 09 giờ | PENDING, NOT_QUOTED | Chưa có báo giá. |

**Đối chiếu tổng quan.** Có 5 phiếu, trong đó 2 hoàn thành, 1 chờ tiếp nhận và 1 đang sửa. Thời gian xử lý trung bình là (6 + 18) / 2 = 12 giờ. Tổng chi phí chấp thuận là 300.000 + 200.000 + 100.000 = 600.000 ₫. Khoản 100.000 ₫ của C đã được duyệt dù chưa sửa xong.

**Đối chiếu tháng.** Tháng 1 có 1 phiếu, 1 hoàn thành, 300.000 ₫ được chấp thuận. Tháng 2 có 4 phiếu, 1 hoàn thành, 300.000 ₫ được chấp thuận. Khi A sửa xong vào tháng 2, chỉ số hoàn thành của nhóm phiếu tạo tháng 1 tăng. Các tháng còn lại có ba giá trị bằng 0.

## 28. Ví dụ hợp đồng cho một lượt sửa

Các ID và nội dung dưới đây minh họa một giao dịch. Giả sử KH đã sở hữu thiết bị 42, KTV và KH đều đang đăng nhập đúng vai trò. Khi chạy nghiệm thu, lấy ID được trả về ở bước tạo để dùng cho các bước sau.

| Bước và phương thức | Body JSON minh họa | Kết quả cần đọc |
|---|---|---|
| 1. KH tạo phiếu, POST /api/repair-requests | {"deviceId":42,"issueDescription":"Máy mất nguồn khi rút sạc.","severity":"HIGH"} | 201. Lấy id và requestCode. status=PENDING, quoteStatus=NOT_QUOTED. |
| 2. KTV lập báo giá, PUT /api/repair-requests/{id}/quote | {"inspectionResult":"Pin không giữ điện sau khi sạc.","rootCause":"Pin đã chai.","warrantyStatus":"OUT_OF_WARRANTY","estimatedCost":350000} | 200. Có technicianId và estimatedCost=350000. Phiếu chuyển QUOTED. |
| 3. KH chấp thuận, PATCH /api/repair-requests/{id}/quote-response | {"action":"ACCEPT","note":"Đồng ý thay pin."} | 200. status=IN_PROGRESS, quoteStatus=ACCEPTED. |
| 4. KTV sửa xong, PATCH /api/repair-requests/{id}/status | {"status":"COMPLETED","note":"Đã thay pin và chạy kiểm tra."} | 200. Có completedAt và mốc COMPLETED. |
| 5. KTV bàn giao, PATCH /api/repair-requests/{id}/status | {"status":"DELIVERED","note":"Khách đã kiểm tra và nhận máy."} | 200. status=DELIVERED. Có đủ năm mốc tính từ khi tạo. |

**Cách đọc lỗi.** Nếu ở bước 2 thiết bị đã hết hạn mà KTV gửi IN_WARRANTY, phản hồi có status bằng 400, error bằng VALIDATION_ERROR và fieldErrors có khóa warrantyStatus. Giao diện hiển thị message của máy chủ. Khi đọc lại, phiếu vẫn ở PENDING, sẵn sàng nhận báo giá đúng.

**Biến thể từ chối.** Thay bước 3 bằng {"action":"REJECT","note":"Tôi xin nhận lại máy."}. Chi tiết phải cho thấy CANCELLED, REJECTED và ba mốc. KTV dừng quy trình tại đây. Tổng chi phí được chấp thuận từ lượt này bằng 0.

## 29. Đọc dữ liệu trên phiếu và nhật ký

| Trường hoặc nhóm trường | Nguồn và ý nghĩa | Cách diễn giải trên giao diện |
|---|---|---|
| id, requestCode | ID nội bộ định tuyến API. Mã REQ hiển thị cho người dùng, gồm năm tháng và số lấy từ sequence chung. | Dùng mã để đối chiếu với KH. Khoảng trống giữa các số thứ tự không xác định số phiếu bị mất. |
| customerId, customerName, customerPhone, customerEmail | Chủ phiếu và thông tin liên hệ từ tài khoản liên kết. | Dùng liên hệ hiện hành khi trao đổi. Nếu KH sửa hồ sơ, lần đọc chi tiết sau có thể hiện thông tin mới. |
| device | Thiết bị liên kết, gồm brandName, categoryName, model, serialNumber, purchaseDate, warrantyEndDate và underWarranty. | Dùng serial để phân biệt hai thiết bị cùng model. underWarranty là tình trạng theo ngày đang xét. |
| technicianId, technicianName | KTV được gán khi lập báo giá. Có thể trống khi phiếu đang chờ tiếp nhận. | Xem người thao tác từng mốc ở nhật ký riêng. |
| warrantyStatus, estimatedCost | Kết luận áp dụng cho lần sửa và số tiền KTV đã báo. Có thể trống trước khi lập báo giá. | Phân biệt giá bằng 0 với chưa báo giá. Giữ kết luận đã ghi dù thiết bị hết hạn sau đó. |
| status, quoteStatus | Tiến độ phiếu và quyết định về báo giá. Các cặp hợp lệ ở mục 3. | Dựa vào cả trạng thái và vai trò để hiện thao tác tiếp theo. |
| createdAt, completedAt, updatedAt | Mốc tạo, mốc sửa xong và mốc cập nhật của phiếu. | Lấy ngày bàn giao từ mốc DELIVERED. Tính thời gian xử lý đến completedAt. |
| statusLogs[] | Mỗi mốc có id, status, note, updatedById, updatedByName, updatedByRole, createdAt. | Trang chi tiết trình bày theo thứ tự thời gian. Với cùng thời điểm, dùng ID mốc để xếp thứ tự. |
| Metadata tệp | Gọi API attachments của phiếu để lấy id, originalName, contentType, sizeBytes, createdAt. | Ghép ID phiếu và ID tệp khi lấy nội dung. Tệp không nằm trong JSON chi tiết phiếu. |

## 30. Truy vết nghiệm thu chi tiết

Bắt đầu từ nghiệp vụ cần kiểm tra, tìm yêu cầu FR ở phần chính rồi thực hiện các tình huống tương ứng. Khi ghi kết quả, lưu mã phiếu hoặc ID dữ liệu mẫu, người thao tác theo vai trò, trạng thái trước và sau, phản hồi API và số mốc nhật ký khi có thay đổi trên phiếu.

| Nhóm chức năng | Yêu cầu và tiêu chí | Nơi đối chiếu trong mã nguồn |
|---|---|---|
| Xác thực và phục hồi phiên | FR-01–03. AC-01–02, AC-14–17. | AuthService, TokenBlacklistService, AuthContext.jsx. |
| Hồ sơ, hãng và loại | FR-04–06. AC-03, AC-18–21. | UserService, BrandService, DeviceCategoryService. |
| Thiết bị và hạn bảo hành | FR-07–08. AC-04–05, AC-22–25. | CustomerDeviceService, CustomerDevicesPage.jsx. |
| Phiếu mới và bằng chứng | FR-09, FR-17. AC-06–07, AC-12, AC-26–29. | RepairRequestService, RepairAttachmentService, CustomerRequestsPage.jsx. |
| Chi tiết, kiểm tra và báo giá | FR-10–11. AC-08, AC-30–33, AC-41. | DtoMapper, RepairRequestService, TechRequestDetailPage.jsx. |
| Duyệt giá, tiến độ và nhật ký | FR-12–13, FR-16. AC-09–10, AC-34–37. | RepairRequestService, CustomerRequestDetailPage.jsx, RepairStatusLogRepository. |
| Tra cứu phiếu và thiết bị | FR-14, FR-18. AC-13, AC-38–41. | RepairRequestController, CustomerDeviceController, LiteralSearch. |
| Thống kê | FR-15. AC-11, AC-42–45. | RepairRequestRepository, StatisticsService, TechDashboardPage.jsx. |

**Phân biệt tiêu chí và bằng chứng.** AC-01 đến AC-45 mô tả kết quả mong đợi. Khi nghiệm thu, ghi kết quả quan sát của từng ca trên phiên bản đang chạy. Ví dụ ở mục 27 và 28 là dữ liệu thiết kế cho việc kiểm tra; kết quả các lần chạy đã ghi trong kho mã được dẫn ở mục 19.

## 31.1. Nghiệm thu · Tài khoản, hồ sơ và danh mục

### Đăng ký, đăng nhập và kết thúc phiên

| Mã | Cho trước và thao tác | Kết quả cần đạt |
|---|---|---|
| AC-14 | Email an@example.test đã được sử dụng. Đăng ký với AN@example.test. | HTTP 409, EMAIL_EXISTS gắn với email. Số tài khoản giữ nguyên. |
| AC-15 | Các trường khác hợp lệ. So sánh mật khẩu 72 ký tự ASCII với mật khẩu 37 chữ “á” (74 byte UTF-8). Dùng hai email mới. | Mật khẩu đầu đạt giới hạn. Mật khẩu sau bị từ chối với lỗi ở password. |
| AC-16 | Có hai tab dùng cùng phiên. Đăng xuất ở tab thứ nhất rồi tải lại hồ sơ ở tab thứ hai. | Tab thứ hai yêu cầu đăng nhập. API từ chối token cũ với 401. |
| AC-17 | Người dùng có token, dịch vụ đọc hồ sơ tạm trả lỗi máy chủ. Mở trang được bảo vệ rồi mở /login. | Trang đầu cho thử tải hồ sơ. Biểu mẫu đăng nhập vẫn sử dụng được. |

### Chỉnh sửa hồ sơ, hãng và loại thiết bị

| Mã | Cho trước và thao tác | Kết quả cần đạt |
|---|---|---|
| AC-18 | Hai tab cùng mở hồ sơ. A lưu số điện thoại mới, B lưu địa chỉ từ bản cũ. | B nhận 409. Tải lại hiển thị điện thoại của A. B có thể nhập lại địa chỉ trên bản mới. |
| AC-19 | Đã có hãng “Aster”. KTV tạo hãng “ aster ”. | HTTP 409, NAME_EXISTS. Danh sách chỉ có một hãng tương ứng. |
| AC-20 | KTV tạo loại thiết bị với số tháng lần lượt là 0, 120 và 121, dùng các tên khác nhau. | Hai giá trị biên đầu được chấp nhận. 121 bị từ chối ở defaultWarrantyMonths. |
| AC-21 | Một thiết bị đang tham chiếu loại được chọn. KTV xác nhận xóa loại đó. | HTTP 409, RESOURCE_IN_USE. Tải lại thiết bị vẫn thấy loại đã liên kết. |

## 31.2. Nghiệm thu · Thiết bị, gửi phiếu và bằng chứng

### Đăng ký thiết bị và xác định hạn bảo hành

| Mã | Cho trước và thao tác | Kết quả cần đạt |
|---|---|---|
| AC-22 | Loại có 1 tháng bảo hành. Nhập ngày mua 31/01/2024, sau đó thử 31/01/2025 ở chế độ gợi ý. | Hạn lần lượt là 29/02/2024 và 28/02/2025. |
| AC-23 | Loại có 0 tháng bảo hành, ngày mua 15/05/2025. Lưu theo gợi ý. | Ngày hết hạn là 15/05/2025. API chấp nhận hai ngày bằng nhau. |
| AC-24 | KH A đã đăng ký serial TC-001. KH B đăng ký thiết bị khác với serial “ tc-001 ”. | HTTP 409, SERIAL_EXISTS. Thiết bị đầu vẫn thuộc A. |
| AC-25 | Phiếu duy nhất của thiết bị vừa chuyển từ COMPLETED sang DELIVERED. KH thử mở phiếu mới và sửa model. | Mở phiếu mới được phép. Sửa model bị từ chối với DEVICE_HAS_HISTORY. |

### Gửi phiếu và lưu bằng chứng

| Mã | Cho trước và thao tác | Kết quả cần đạt |
|---|---|---|
| AC-26 | Mô tả dài 9 rồi 10 ký tự sau khi bỏ khoảng trắng hai đầu, cùng thiết bị hợp lệ. | Lần đầu bị từ chối. Lần sau tạo đúng một phiếu với một mốc PENDING. |
| AC-27 | Có sáu ảnh PNG nhỏ, hợp lệ. KH gửi cả sáu ảnh trong cùng một phiếu. | HTTP 400, lỗi attachments. Thiết bị vẫn có thể gửi lại yêu cầu hợp lệ. |
| AC-28 | Ba video hợp lệ, mỗi video 17 MiB. Yêu cầu vượt tổng 50 MiB. | Lượt gửi bị từ chối. Không xuất hiện phiếu hay tệp nào của lượt đó trong lịch sử. |
| AC-29 | Hai KH có hai phiếu khác nhau. Chủ phiếu A xem tệp trên A rồi chọn một ID tệp thực tế của B dưới đường dẫn A. | Tệp của A mở được. Cặp ID không khớp trả 404. |

## 31.3. Nghiệm thu · Báo giá, quyết định và bàn giao

### Kỹ thuật viên kiểm tra và lập báo giá

| Mã | Cho trước và thao tác | Kết quả cần đạt |
|---|---|---|
| AC-30 | Thiết bị hết hạn đúng hôm nay. KTV lập báo giá trong bảo hành giá 0. | Phiếu chuyển QUOTED. Chi phí lưu là số 0, phân biệt được với chưa có báo giá. |
| AC-31 | KTV nhập 350.000 đồng, đổi lựa chọn bảo hành rồi gửi với dữ liệu hợp lệ. | Giá hiển thị và giá đã lưu đều là 350.000 đồng. KH xem được kết luận cho lần sửa. |
| AC-32 | Hai KTV cùng mở một phiếu PENDING. A gửi trước, B gửi khi phiếu đang QUOTED. | A thành công. B nhận 409, CONCURRENT_UPDATE. Chỉ có một mốc QUOTED. |
| AC-33 | KTV đang nhập chẩn đoán ở phiếu A, chuyển sang phiếu B trước khi gửi. | Mã, thiết bị, chẩn đoán và thao tác lưu ở trang B đều thuộc B. Bản nháp của A không xuất hiện trên B. |

### Khách duyệt báo giá và kỹ thuật viên bàn giao

| Mã | Cho trước và thao tác | Kết quả cần đạt |
|---|---|---|
| AC-34 | Chủ phiếu chọn từ chối nhưng đóng hộp xác nhận. | Chi tiết vẫn ở QUOTED và PENDING_APPROVAL, chưa phát sinh mốc mới. |
| AC-35 | Hai tab mở cùng báo giá. A đồng ý rồi B gửi từ chối. | Lần sau nhận 400, INVALID_STATE. Phiếu vẫn IN_PROGRESS, có đúng một quyết định. |
| AC-36 | KTV chuẩn bị xác nhận sửa xong. Nhập “ OK ” rồi nhập “Đã thay cổng sạc”. | Ghi chú đầu dài 2 ký tự sau khi cắt khoảng trắng nên bị từ chối. Ghi chú sau được lưu. |
| AC-37 | KTV A lập báo giá. KTV B xác nhận bàn giao sau khi sửa xong. | Nhật ký bàn giao ghi B. Chi tiết vẫn xác định A là KTV đã được gán từ bước báo giá. |

## 31.4. Nghiệm thu · Tra cứu và thống kê

### Tra cứu phiếu, thiết bị và lịch sử

| Mã | Cho trước và thao tác | Kết quả cần đạt |
|---|---|---|
| AC-38 | Danh sách có hai phiếu cùng loại và khác trạng thái. Lọc loại này cùng trạng thái DELIVERED. | Chỉ xuất hiện phiếu đã bàn giao thuộc đúng loại. Tổng phân trang phản ánh cùng bộ lọc. |
| AC-39 | KTV tìm phiếu với page=0 và size=100, sau đó tăng size thành 101. | Lượt đầu hợp lệ. Lượt sau trả 400 thay vì tải toàn bộ dữ liệu. |
| AC-40 | Một thiết bị chưa có phiếu, serial TC-A19. KTV tìm thiết bị theo “a19”, rồi tra danh sách phiếu bằng cùng chuỗi ở bộ lọc khách hàng. | Tra thiết bị thấy TC-A19. Tra phiếu không sinh kết quả cho thiết bị chưa từng sửa. |
| AC-41 | KH A và B đều có phiếu đã bàn giao. A chọn bộ lọc DELIVERED trên danh sách cá nhân. | A chỉ thấy phiếu của mình. Mở phiếu của B theo ID nhận 403. |

### Đối soát thống kê theo dữ liệu mẫu

| Mã | Cho trước và thao tác | Kết quả cần đạt |
|---|---|---|
| AC-42 | Dùng bộ dữ liệu A–E ở mục 27.2 (trang 40). KTV xem tổng quan và chọn năm tạo phiếu. | Các KPI và hai dòng tháng khớp phép tính trên. Có đủ 12 dòng theo thứ tự tháng. |
| AC-43 | Hệ thống chỉ có một phiếu đang sửa đã được duyệt 100.000 ₫. | Thời gian trung bình là null vì chưa có mẫu. Số hoàn thành bằng 0 và tổng chấp thuận bằng 100.000 ₫. |
| AC-44 | KTV xem từng năm 2000, 2100, sau đó gửi năm 2101. | Hai năm biên hợp lệ. Năm 2101 nhận 400 với lỗi ở year. |
| AC-45 | Tạo phiếu lúc 17 giờ 30 UTC ngày 31/12. KTV xem báo cáo theo hai năm liền kề. | Phiếu nằm trong tháng 1 của năm sau, vì giờ Việt Nam đã sang 00 giờ 30 ngày 01/01. |
