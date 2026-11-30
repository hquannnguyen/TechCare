# Đặc tả yêu cầu phần mềm quản lý bảo hành và sửa chữa thiết bị điện tử

**Tên dự án:** TechCare — Đề 16  
**Mã tài liệu:** SRS-DE16  
**Phiên bản:** 1.0 — ngày 29/11/2026  
**Công nghệ đã chọn:** React, Java Spring Boot, PostgreSQL  
**Đối tượng sử dụng:** Nhóm phát triển, người kiểm thử và giảng viên đánh giá.

Tài liệu quy định hành vi của website từ đăng ký tài khoản, đăng ký thiết bị, gửi yêu cầu, kiểm tra và báo giá đến sửa chữa, bàn giao và thống kê. Đây là cơ sở triển khai và nghiệm thu; các tiêu chí kiểm thử trong tài liệu là kết quả mong đợi, không phải kết quả chạy thử đã đạt.

## 1 Mục đích và phạm vi

### 1.1 Mục tiêu

- Khách hàng tự quản lý thông tin liên hệ, thiết bị và lịch sử sửa chữa của mình.
- Nhân viên kỹ thuật quản lý hãng, loại thiết bị, yêu cầu tiếp nhận, kết quả kiểm tra, báo giá và tiến độ.
- Chỉ thực hiện sửa chữa sau khi chủ yêu cầu chấp nhận báo giá.
- Lưu người thực hiện, thời điểm và ghi chú cho mỗi sự kiện chuyển trạng thái.
- Cung cấp tra cứu nhiều điều kiện và bốn chỉ tiêu thống kê đúng đề bài.
- Kiểm tra xác thực, vai trò, quyền sở hữu dữ liệu và quy tắc nghiệp vụ tại máy chủ.

### 1.2 Phạm vi bắt buộc theo đề bài

| Mã nguồn | Nhóm yêu cầu | Kết quả cần cung cấp |
|---|---|---|
| SRC-01 | Tài khoản và hồ sơ | Đăng ký, đăng nhập, đăng xuất, thông tin liên hệ, lịch sử yêu cầu |
| SRC-02 | Danh mục thiết bị | Thêm và sửa hãng; thêm và sửa loại có tên, mô tả, thông tin bảo hành tham khảo |
| SRC-03 | Thiết bị khách hàng | Đăng ký tên, hãng, loại, model, serial duy nhất, ngày mua, thời hạn bảo hành |
| SRC-04 | Yêu cầu sửa chữa | Chọn thiết bị, mô tả lỗi, mức độ ảnh hưởng; sinh mã, thời điểm, trạng thái Chờ tiếp nhận |
| SRC-05 | Tiếp nhận và báo giá | Kết quả kiểm tra, nguyên nhân, chi phí, trạng thái bảo hành; khách đồng ý hoặc từ chối |
| SRC-06 | Tiến độ | Đang sửa, Đã sửa xong, Đã bàn giao; lưu thời điểm và ghi chú; khách chỉ xem phiếu của mình |
| SRC-07 | Tra cứu và thống kê | Tra cứu mã, khách hàng, loại, trạng thái; thống kê tháng, hoàn thành, thời gian trung bình, chi phí được chấp nhận |
| SRC-08 | Yêu cầu chung | Full-stack, REST API, băm mật khẩu, duy trì và kết thúc đăng nhập, ít nhất hai vai trò, kiểm tra dữ liệu và lý do từ chối |

### 1.3 Các quyết định nghiệp vụ đề xuất

Đề bài chưa chốt các chi tiết sau. Phiên bản SRS này dùng các quyết định dưới đây làm cơ sở triển khai; nhóm có thể điều chỉnh và tăng phiên bản tài liệu khi thống nhất khác.

| Mã | Quyết định áp dụng |
|---|---|
| ASM-01 | Có đúng hai vai trò CUSTOMER và TECHNICIAN. Tài khoản nhân viên được khởi tạo bằng seed hoặc thao tác quản trị vận hành, không có đăng ký công khai cho nhân viên. |
| ASM-02 | Dùng JWT và cơ chế thu hồi token phía máy chủ. Không bổ sung refresh token ở phạm vi cơ sở. Thời hạn token đề xuất 24 giờ. |
| ASM-03 | Gộp tiếp nhận, kiểm tra và phát hành báo giá thành một lần lưu. Chưa có trạng thái riêng Đã tiếp nhận hoặc Đang kiểm tra. |
| ASM-04 | Khách chấp nhận báo giá thì phiếu chuyển sang Đang sửa. Trạng thái này bao gồm việc đã được phép thực hiện sửa chữa; không khẳng định thao tác sửa vật lý bắt đầu ngay lúc khách bấm đồng ý. |
| ASM-05 | Khách từ chối báo giá thì phiếu kết thúc ở CANCELLED, hiển thị Đã từ chối sửa chữa. Không mở lại hoặc báo giá lại trong phiên bản cơ sở. |
| ASM-06 | Mỗi phiếu có một báo giá; báo giá đã phát hành không chỉnh sửa. Muốn hỗ trợ điều chỉnh báo giá cần mở rộng quản lý phiên bản và xin chấp thuận lại. |
| ASM-07 | Một thiết bị chỉ có tối đa một phiếu chưa kết thúc; phải DELIVERED hoặc CANCELLED mới tạo phiếu tiếp theo. |
| ASM-08 | Tiền tệ VND, không quản lý thanh toán. Chi phí được chấp nhận là giá trị báo giá khách đã đồng ý, không phải doanh thu đã thu tiền. |
| ASM-09 | Ngày hết hạn bảo hành có hiệu lực đến hết ngày ghi nhận. Kiểm tra thời hạn tại thời điểm lập báo giá; nhân viên xác nhận phạm vi áp dụng theo tình trạng thực tế. |
| ASM-10 | Tổng quan thống kê lấy toàn bộ dữ liệu; biểu đồ tháng lọc theo năm gửi yêu cầu. Thời gian xử lý tính từ gửi yêu cầu đến sửa xong, bao gồm thời gian khách chờ/duyệt báo giá. |
| ASM-11 | Cho sửa hoặc xóa thiết bị khi chưa từng có phiếu; khóa thông tin định danh và bảo hành sau khi đã có phiếu để giữ lịch sử. Xóa danh mục chỉ khi chưa được sử dụng. |
| ASM-12 | Thời gian nghiệp vụ dùng Asia/Ho_Chi_Minh (UTC+7); thời điểm hệ thống lưu thống nhất UTC, trả ISO 8601 có múi giờ. |

### 1.4 Ngoài phạm vi cơ sở

Thanh toán trực tuyến, xuất hóa đơn, quản lý kho linh kiện, mua bán thiết bị, tích hợp bảo hành hãng, SMS/email, quên mật khẩu qua email, tải ảnh/tệp, nhiều chi nhánh, phân công nhân viên theo ca và vai trò quản trị riêng. Khách tự hủy phiếu trước báo giá, đánh giá dịch vụ, xuất Excel/PDF và bảo hành lại sau sửa là chức năng mở rộng, không phải điều kiện nghiệm thu đề bài.

### 1.5 Ràng buộc học phần

Nhóm tối đa ba sinh viên; phần lớn chức năng hoàn thành trước buổi thi. Mỗi thành viên cần hiểu luồng xuyên suốt React → API → xử lý nghiệp vụ → PostgreSQL và tham gia phần mở rộng trong 20 phút. Báo cáo học phần được soạn bằng Word, nộp PDF khoảng 20–25 trang, có thông tin thành viên, phân công, thiết kế, kỹ thuật, triển khai, kết quả và kiểm thử. SRS là đầu vào của báo cáo, không thay cho toàn bộ báo cáo kết quả.

## 2 Tổng quan hệ thống

### 2.1 Bối cảnh nghiệp vụ

Hệ thống được xây dựng mới theo đề bài; chưa quy định quy trình thủ công hiện tại. Nhu cầu chính là kết nối thông tin thiết bị, chủ sở hữu và tiến độ sửa chữa, giúp khách biết kết quả kiểm tra và chủ động quyết định chi phí trước khi nhân viên sửa.

### 2.2 Kiến trúc dự kiến

```text
Khách hàng hoặc nhân viên
          |
          v
React SPA với biểu mẫu và giao diện theo vai trò
          | REST API bằng JSON qua HTTPS
          v
Spring Boot
  Security -> Controller/DTO -> Service nghiệp vụ -> Repository/JPA
          |
          v
PostgreSQL với khóa ngoại, UNIQUE, CHECK và giao dịch
```

React chịu trách nhiệm hiển thị và kiểm tra sớm trên biểu mẫu. Spring Boot là nơi quyết định quyền truy cập, quyền sở hữu, tính hợp lệ của dữ liệu và chuyển trạng thái. PostgreSQL lưu dữ liệu bền vững và thực thi các ràng buộc toàn vẹn. Không cho trình duyệt kết nối trực tiếp cơ sở dữ liệu. Các quy tắc phải tập trung ở tầng Service để hỗ trợ bổ sung chức năng trong buổi thi.

### 2.3 Tác nhân

| Tác nhân | Mục tiêu | Phạm vi |
|---|---|---|
| Khách chưa đăng nhập | Tạo tài khoản hoặc đăng nhập | Các API xác thực công khai |
| CUSTOMER | Quản lý thông tin, đăng ký thiết bị, gửi yêu cầu, quyết định báo giá, theo dõi | Chỉ dữ liệu thuộc tài khoản hiện tại |
| TECHNICIAN | Quản lý danh mục, kiểm tra, báo giá, cập nhật tiến độ, tra cứu và thống kê | Toàn bộ phiếu và thiết bị phục vụ nghiệp vụ |
| Hệ thống | Sinh mã, thời điểm, bảo vệ dữ liệu, lưu nhật ký, tính thống kê | Tự động theo giao dịch hợp lệ |

## 3 Phân quyền

| Thao tác | Chưa đăng nhập | CUSTOMER | TECHNICIAN |
|---|---|---|---|
| Đăng ký tài khoản khách | Có | Không cần | Không cần |
| Đăng nhập | Có | Có | Có |
| Đăng xuất, xem và sửa hồ sơ | Không | Của mình | Của mình |
| Xem hãng và loại | Không | Có | Có |
| Thêm, sửa, xóa danh mục chưa dùng | Không | Không | Có |
| Đăng ký, sửa, xóa thiết bị theo điều kiện | Không | Của mình | Không |
| Tra cứu toàn bộ thiết bị | Không | Không | Có |
| Tạo phiếu | Không | Cho thiết bị của mình | Không |
| Xem danh sách, chi tiết, lịch sử phiếu | Không | Của mình | Tất cả |
| Kiểm tra và phát hành báo giá | Không | Không | Có |
| Chấp nhận hoặc từ chối báo giá | Không | Phiếu của mình | Không |
| Cập nhật sửa xong, bàn giao | Không | Không | Có |
| Xem thống kê toàn hệ thống | Không | Không | Có |
| Đổi vai trò qua API hồ sơ/đăng ký | Không | Không | Không |

**BR-01:** Vai trò, userId và customerId dùng kiểm tra quyền phải lấy từ danh tính đã được máy chủ xác thực. Không tin dữ liệu gửi từ React. Sai vai trò hoặc sai chủ sở hữu trả 403; phản hồi không tiết lộ nội dung tài nguyên bị từ chối.

**BR-02:** Việc ẩn menu hoặc bảo vệ route React chỉ hỗ trợ trải nghiệm. Mọi API đọc/ghi đều phải tự kiểm tra quyền. Danh sách của khách không nhận customerId để đổi phạm vi xem.

**BR-03:** Nhân viên được xem thông tin liên hệ cần thiết để xử lý phiếu; không được xem mật khẩu, passwordHash hoặc token của khách. Nhân viên không có quyền đồng ý báo giá thay khách.

## 4 Quy trình và trạng thái nghiệp vụ

### 4.1 Luồng tổng thể

1. Khách đăng ký hoặc đăng nhập, hoàn thiện thông tin liên hệ.
2. Khách chọn hãng và loại, đăng ký thiết bị với serial duy nhất.
3. Khách chọn thiết bị, mô tả lỗi và mức độ ảnh hưởng rồi gửi yêu cầu.
4. Máy chủ sinh mã, thời điểm gửi, PENDING và nhật ký đầu tiên.
5. Nhân viên mở phiếu, kiểm tra thiết bị, ghi kết quả, nguyên nhân, trạng thái bảo hành và chi phí.
6. Nhân viên phát hành báo giá; phiếu thành QUOTED, báo giá PENDING_APPROVAL.
7. Khách đọc báo giá và quyết định. ACCEPT chuyển IN_PROGRESS; REJECT chuyển CANCELLED.
8. Nhân viên ghi kết quả sửa và chuyển COMPLETED; máy chủ lưu thời điểm hoàn thành.
9. Sau khi giao thiết bị cho khách, nhân viên chuyển DELIVERED và ghi chú bàn giao.
10. Lịch sử được bảo toàn; các chỉ tiêu thống kê phản ánh dữ liệu đã ghi nhận thành công.

### 4.2 Trạng thái phiếu

| Giá trị | Hiển thị | Ý nghĩa | Kết thúc |
|---|---|---|---|
| PENDING | Chờ tiếp nhận | Đã gửi, chưa phát hành báo giá | Không |
| QUOTED | Chờ duyệt báo giá | Đã có kết quả kiểm tra và báo giá | Không |
| IN_PROGRESS | Đang sửa | Khách đã đồng ý và cho phép sửa chữa | Không |
| COMPLETED | Đã sửa xong | Hoàn tất kỹ thuật, chờ bàn giao | Không |
| DELIVERED | Đã bàn giao | Đã trả thiết bị cho khách | Có |
| CANCELLED | Đã từ chối sửa chữa | Khách từ chối báo giá | Có |

### 4.3 Ma trận chuyển trạng thái

| Từ | Sự kiện và người thực hiện | Sang | Điều kiện và dữ liệu bắt buộc |
|---|---|---|---|
| Chưa tồn tại | Khách gửi yêu cầu | PENDING | Thiết bị của khách; dữ liệu hợp lệ; không có phiếu đang mở |
| PENDING | Nhân viên phát hành báo giá | QUOTED | inspectionResult, rootCause, warrantyStatus, estimatedCost |
| QUOTED | Chủ phiếu ACCEPT | IN_PROGRESS | quoteStatus=PENDING_APPROVAL; chuyển quoteStatus=ACCEPTED |
| QUOTED | Chủ phiếu REJECT | CANCELLED | quoteStatus=PENDING_APPROVAL; chuyển quoteStatus=REJECTED |
| IN_PROGRESS | Nhân viên xác nhận sửa xong | COMPLETED | Báo giá ACCEPTED; ghi chú kết quả sửa; lưu completedAt |
| COMPLETED | Nhân viên xác nhận bàn giao | DELIVERED | Ghi chú bàn giao |

**BR-04:** Không chuyển lùi, bỏ qua bước, chuyển sang chính trạng thái hiện tại hoặc sửa phiếu đã kết thúc. Không xóa phiếu. Sai bước trả 400 với lý do; xung đột do cập nhật đồng thời trả 409.

**BR-05:** Mỗi lần chuyển lưu nhật ký cùng giao dịch với phiếu. Nếu ghi nhật ký thất bại, toàn bộ thay đổi bị rollback. Sự kiện chấp nhận/từ chối phải ghi đúng người thực hiện là khách.

**BR-06:** Một thiết bị có thể có nhiều phiếu theo thời gian, nhưng không có hai phiếu thuộc PENDING, QUOTED, IN_PROGRESS hoặc COMPLETED cùng lúc.

**BR-07:** Nhật ký chỉ được thêm, không có API sửa/xóa. Hiển thị tăng dần theo createdAt, rồi id để phân biệt sự kiện cùng thời điểm.

### 4.4 Các enum khác

| Trường | Giá trị | Hiển thị |
|---|---|---|
| role | CUSTOMER / TECHNICIAN | Khách hàng / Nhân viên kỹ thuật |
| severity | LOW / MEDIUM / HIGH / CRITICAL | Nhẹ / Trung bình / Nặng / Nghiêm trọng |
| quoteStatus | NOT_QUOTED / PENDING_APPROVAL / ACCEPTED / REJECTED | Chưa báo giá / Chờ phản hồi / Đã chấp nhận / Đã từ chối |
| warrantyStatus | IN_WARRANTY / OUT_OF_WARRANTY | Thuộc bảo hành / Không thuộc bảo hành |

LOW: chức năng phụ bị ảnh hưởng, vẫn dùng được. MEDIUM: sử dụng bị hạn chế. HIGH: chức năng chính không hoạt động. CRITICAL: không sử dụng được hoặc khách báo dấu hiệu nguy hiểm. Mức độ là thông tin khách khai báo để hỗ trợ ưu tiên, không tự động thay đổi trạng thái hoặc chi phí.

Enum lưu và trả dưới dạng mã viết hoa. Giá trị không hợp lệ bị từ chối 400; giao diện không tự gán một trạng thái khác. warrantyStatus là null trước khi kiểm tra và phải có giá trị khi phát hành báo giá.

## 5 Yêu cầu chức năng chi tiết

Mọi chức năng dưới đây áp dụng ma trận quyền ở mục 3, dữ liệu ở mục 6 và hợp đồng API ở mục 9. Mức ưu tiên P0 là bắt buộc để nghiệm thu đề bài; P1 là hoàn thiện đề xuất.

### FR-01 Đăng ký tài khoản khách hàng P0

**Tác nhân:** Khách chưa đăng nhập. **Tiền điều kiện:** Email chưa được sử dụng.

**Luồng chính:** Mở đăng ký → nhập họ tên, email, mật khẩu, xác nhận mật khẩu, điện thoại, địa chỉ → React kiểm tra → máy chủ chuẩn hóa email, kiểm tra trùng, băm mật khẩu → tạo CUSTOMER đang hoạt động → thông báo thành công. Có thể đăng nhập ngay bằng token trả về theo hợp đồng hiện có.

**Hậu điều kiện:** Một tài khoản tồn tại, mật khẩu không lưu rõ. Mật khẩu xác nhận chỉ dùng tại giao diện, không lưu cơ sở dữ liệu.

**Ngoại lệ:** Email trùng trả 409; thiếu/sai dữ liệu trả 400; mật khẩu xác nhận không khớp thì biểu mẫu không gửi. Body có role hoặc isActive không được làm thay đổi quyền; hợp đồng đích từ chối field ngoài danh sách cho phép.

### FR-02 Đăng nhập P0

**Tác nhân:** Khách hoặc nhân viên. **Tiền điều kiện:** Có tài khoản hoạt động.

**Luồng chính:** Nhập email và mật khẩu → máy chủ xác minh hash → cấp token chứa định danh và thời điểm hết hạn → React tải hồ sơ và chuyển đến màn hình theo vai trò.

**Hậu điều kiện:** Các API cần xác thực nhận token hợp lệ. **Ngoại lệ:** Sai email/mật khẩu trả chung “Email hoặc mật khẩu không đúng”; tài khoản không hoạt động không được đăng nhập. Token hết hạn hoặc bị sửa bị từ chối, người dùng cần đăng nhập lại. Không ghi mật khẩu hoặc token đầy đủ vào log.

### FR-03 Đăng xuất P0

**Tác nhân:** Người đã đăng nhập. **Luồng chính:** Chọn đăng xuất → máy chủ thu hồi token hiện tại đến thời điểm hết hạn → React xóa thông tin đăng nhập và dữ liệu cá nhân trong bộ nhớ → chuyển về đăng nhập.

**Hậu điều kiện:** Dùng lại token đó để gọi API phải nhận 401, kể cả khi máy chủ khởi động lại. Token ở phiên đăng nhập khác không bị thu hồi trong phạm vi chức năng này.

**Ngoại lệ:** Mất kết nối trước khi máy chủ xác nhận thì hiển thị “Chưa xác nhận đăng xuất với máy chủ, vui lòng thử lại”; không tuyên bố token đã bị vô hiệu hóa. Với token hết hạn/đã thu hồi, React xóa trạng thái và coi phiên đã kết thúc.

### FR-04 Xem và cập nhật hồ sơ P0

**Tác nhân:** Người đã đăng nhập. **Luồng chính:** Tải hồ sơ của danh tính hiện tại → sửa họ tên, điện thoại, địa chỉ → kiểm tra và lưu → hiển thị dữ liệu mới.

**Hậu điều kiện:** Chỉ hồ sơ của người thực hiện thay đổi. Email và vai trò chỉ đọc ở phiên bản này. **Ngoại lệ:** Field không hợp lệ trả lỗi tại field; gửi userId, role, email hoặc passwordHash qua cập nhật hồ sơ bị từ chối. Thay đổi thông tin liên hệ không đổi chủ sở hữu phiếu.

### FR-05 Quản lý hãng sản xuất P0

**Tác nhân:** Nhân viên. **Tiền điều kiện:** Đã đăng nhập đúng vai trò.

**Luồng chính:** Xem danh sách → chọn thêm hoặc sửa → nhập tên, mô tả → kiểm tra tên duy nhất → lưu → danh sách và lựa chọn hãng được cập nhật.

**Ngoại lệ:** Tên rỗng/quá dài trả 400; trùng tên sau chuẩn hóa trả 409; sửa id không tồn tại trả 404. Xóa hãng chưa dùng là P1; hãng đã có thiết bị tham chiếu không được xóa, trả 409. Khách chỉ được đọc.

### FR-06 Quản lý loại thiết bị P0

**Tác nhân:** Nhân viên. **Luồng chính:** Xem danh sách → thêm/sửa tên, mô tả, số tháng bảo hành tham khảo và ghi chú chính sách → lưu.

**Quy tắc:** Số tháng từ 0 đến 120. Thông tin tham khảo dùng gợi ý khi đăng ký thiết bị, không ghi đè bảo hành của thiết bị đã tồn tại và không tự quyết định miễn phí sửa chữa.

**Ngoại lệ:** Trùng tên 409; số tháng âm hoặc quá 120 trả 400. Xóa loại chưa dùng là P1; có thiết bị tham chiếu thì từ chối 409.

### FR-07 Đăng ký thiết bị P0

**Tác nhân:** Khách hàng. **Tiền điều kiện:** Hãng và loại tồn tại.

**Luồng chính:** Nhập tên, hãng, loại, model, serial, ngày mua, ngày hết hạn bảo hành → kiểm tra → máy chủ gán customerId từ token → chuẩn hóa serial → lưu → hiển thị trong Thiết bị của tôi.

**BR-08:** Serial được trim và chuyển chữ hoa trước khi so sánh/lưu; tính duy nhất toàn hệ thống. “ sn-001 ” và “SN-001” là một serial. Trùng serial không tiết lộ thông tin chủ thiết bị đang có.

**BR-09:** Ngày mua không sau ngày hiện tại; ngày hết hạn không trước ngày mua. Nếu chọn bảo hành 0 tháng thì ngày hết hạn bằng ngày mua. Ngày hết hạn là dữ liệu lưu chính; số tháng tham khảo chỉ dùng tính gợi ý theo lịch, ngày vượt cuối tháng được chặn về ngày cuối tháng đích.

**Ngoại lệ:** Hãng/loại không tồn tại trả 404; serial trùng trả 409; ngày sai trả 400. Khi hai khách cùng gửi một serial, chỉ một giao dịch được tạo thành công.

### FR-08 Quản lý danh sách thiết bị P0 và sửa xóa P1

**Tác nhân:** Khách xem thiết bị của mình; nhân viên tra cứu toàn hệ thống.

**Luồng chính:** Tải danh sách đúng phạm vi → xem thông tin thiết bị → khách chọn tạo yêu cầu; nhân viên lọc theo serial, khách hàng, loại thiết bị.

**Sửa/xóa đề xuất:** Chỉ chủ sở hữu được thao tác và chỉ khi thiết bị chưa có bất kỳ phiếu nào. Không chuyển thiết bị sang tài khoản khác. Sau khi có lịch sử, mọi field định danh/bảo hành khóa để lịch sử không bị thay đổi gián tiếp.

**Ngoại lệ:** Sai chủ sở hữu 403; không tồn tại 404; đã có phiếu 409. Danh sách trống phải hiển thị lời giải thích và nút đăng ký thiết bị cho khách.

### FR-09 Gửi yêu cầu sửa chữa P0

**Tác nhân:** Khách. **Tiền điều kiện:** Thiết bị thuộc khách và không có phiếu chưa kết thúc.

**Luồng chính:** Chọn thiết bị → mô tả lỗi → chọn mức độ → gửi → máy chủ sinh requestCode và createdAt → tạo PENDING, NOT_QUOTED → tạo log gửi yêu cầu → trả mã cho khách.

**BR-10:** Mã dạng REQ-YYYYMM-NNNN, phần số tối thiểu bốn chữ số và được phép dài hơn. Mã duy nhất, không tái sử dụng; không dùng COUNT+1 thiếu khóa để sinh mã. Mọi thời điểm do server tạo, không lấy từ trình duyệt.

**Ngoại lệ:** Thiết bị người khác 403; mô tả rỗng 400; phiếu đang mở 409. Bấm nhiều lần hoặc gửi đồng thời không tạo hai phiếu đang mở. Không cho khách gửi estimatedCost, technicianId, quoteStatus hoặc status để đặt giá trị ban đầu.

### FR-10 Xem chi tiết và lịch sử P0

**Tác nhân:** Chủ phiếu hoặc nhân viên. **Luồng chính:** Mở phiếu → máy chủ kiểm tra quyền → trả thông tin thiết bị, lỗi, báo giá, quyết định, trạng thái, thông tin liên hệ cần thiết và timeline.

**Hậu điều kiện:** Không thay đổi dữ liệu. **Ngoại lệ:** Sai chủ 403; phiếu không tồn tại 404. Báo giá chưa có hiển thị “Chưa có báo giá”, không hiển thị 0 đồng như đã báo giá. Ghi chú nghiệp vụ trong timeline được khách xem; không ghi nội dung riêng tư nội bộ vào field này.

### FR-11 Tiếp nhận kiểm tra và báo giá P0

**Tác nhân:** Nhân viên. **Tiền điều kiện:** Phiếu PENDING.

**Luồng chính:** Mở phiếu → kiểm tra thiết bị → nhập kết quả và nguyên nhân → xác nhận trạng thái bảo hành → nhập chi phí dự kiến, ghi chú → xem lại → phát hành → lưu technicianId của người báo giá, dữ liệu kiểm tra, QUOTED và PENDING_APPROVAL → thêm log.

**BR-11:** Ngày bảo hành trên hồ sơ là căn cứ tham khảo; nhân viên xác nhận khả năng áp dụng. Nếu còn thời hạn nhưng không thuộc phạm vi bảo hành, chọn OUT_OF_WARRANTY và giải thích trong kết quả kiểm tra. Không xác nhận IN_WARRANTY khi đã hết hạn theo hồ sơ; muốn hỗ trợ ngoại lệ cần bổ sung quy trình xác minh riêng.

**BR-12:** Chi phí là tổng số tiền khách cần chấp nhận, lớn hơn hoặc bằng 0. Thuộc bảo hành có thể có chi phí 0; không tự động ép mọi trường hợp còn hạn về 0. Nếu có khoản không được bảo hành, giải thích rõ trong báo giá. Chi phí 0 vẫn cần khách đồng ý.

**Ngoại lệ:** Thiếu thông tin, chi phí âm, hết hạn nhưng xác nhận còn bảo hành trả 400. Phiếu đã báo giá không được ghi đè. Hai nhân viên cùng báo giá thì chỉ một giao dịch thành công, giao dịch còn lại nhận 409 và tải lại chi tiết.

### FR-12 Đồng ý hoặc từ chối báo giá P0

**Tác nhân:** Chủ phiếu. **Tiền điều kiện:** QUOTED và PENDING_APPROVAL.

**Luồng chính:** Đọc kết quả kiểm tra, bảo hành, tổng chi phí → chọn Đồng ý hoặc Từ chối → hộp xác nhận hiển thị mã phiếu và số tiền → gửi ACCEPT/REJECT → máy chủ kiểm tra quyền và trạng thái → lưu quyết định, chuyển trạng thái theo mục 4 và thêm log.

**Hậu điều kiện:** Chỉ một quyết định được ghi nhận. Ghi chú tùy chọn; hệ thống tự bổ sung nội dung sự kiện nếu bỏ trống. Không cho thay đổi quyết định hoặc số tiền sau phản hồi trong phạm vi cơ sở.

**Ngoại lệ:** Nhân viên trả lời thay khách 403; chủ phiếu trả lời khi chưa có báo giá 400; hai phản hồi đồng thời trái nhau chỉ một được chấp nhận. Báo giá từ chối không được đưa vào tổng chi phí chấp nhận.

### FR-13 Cập nhật hoàn thành và bàn giao P0

**Tác nhân:** Nhân viên. **Luồng chính:** Mở phiếu → chọn bước hợp lệ tiếp theo → nhập ghi chú → xác nhận → máy chủ chuyển trạng thái và thêm log.

Khi IN_PROGRESS → COMPLETED, ghi chú mô tả xử lý và kết quả kiểm tra sau sửa; completedAt được gán một lần bởi máy chủ. Khi COMPLETED → DELIVERED, ghi chú xác nhận đã trả thiết bị; thời điểm bàn giao lấy từ log DELIVERED. Nhân viên khác người báo giá vẫn được cập nhật, nhưng phải lưu đúng người thao tác.

**Ngoại lệ:** Chưa được khách chấp nhận, chuyển vượt bước, ghi chú trống hoặc sửa trạng thái đã kết thúc đều bị từ chối. Bàn giao không thay đổi completedAt. Phiếu bị từ chối cần trả thiết bị thực tế nếu đã nhận, nhưng theo dõi việc trả thiết bị không sửa nằm ngoài trạng thái cơ sở của phiên bản này.

### FR-14 Tra cứu phiếu P0

**Tác nhân:** Nhân viên; khách có danh sách riêng lọc theo trạng thái.

**Luồng chính:** Nhập mã phiếu, tên khách, chọn loại và trạng thái → tìm → nhận kết quả phân trang → mở chi tiết.

**BR-13:** Các bộ lọc kết hợp bằng AND. code và customerName tìm chứa chuỗi, không phân biệt hoa/thường, vẫn phân biệt dấu tiếng Việt. Chuỗi được trim; rỗng tương đương không lọc. categoryId và status so sánh chính xác. Không diễn giải ký tự % hoặc _ do người dùng nhập thành wildcard.

**BR-14:** Mặc định page=0, size=10, size tối đa 100; sắp xếp createdAt giảm dần rồi id giảm dần. Trang ngoài phạm vi trả danh sách rỗng, giữ totalElements. Bộ lọc thay đổi phải đưa page về 0. Không có kết quả là 200, không phải lỗi.

### FR-15 Thống kê P0

**Tác nhân:** Nhân viên. **Luồng chính:** Mở dashboard → tải tổng quan → chọn năm cho biểu đồ tháng → nhận đủ 12 tháng theo mục 7.

**Hậu điều kiện:** Không thay đổi dữ liệu. **Ngoại lệ:** Khách gọi trực tiếp trả 403; năm không hợp lệ 400; chưa có dữ liệu vẫn hiển thị số lượng và tổng tiền 0, thời gian trung bình “Chưa có dữ liệu”. Không lấy chỉ tiêu trên trang phân trang hiện tại để đại diện toàn hệ thống.

### FR-16 Bảo vệ giao dịch và lịch sử P0

**Tác nhân:** Hệ thống, phát sinh trong FR-09 đến FR-13.

Kiểm tra quyền, đọc trạng thái hiện tại, kiểm tra điều kiện, cập nhật và ghi log phải thuộc cùng một giao dịch. Sử dụng khóa dòng hoặc cơ chế kiểm soát phiên bản để một quyết định không bị ghi đè bởi request đồng thời. Lỗi giữa giao dịch phải giữ nguyên dữ liệu trước thao tác. Chỉ trả thành công sau khi commit.

## 6 Quy tắc dữ liệu và kiểm tra đầu vào

### 6.1 Quy ước chung

Các giới hạn dưới đây là hợp đồng đích đề xuất. Kiểm tra tại React và lặp lại tại server. Chuỗi bắt buộc không được chỉ chứa khoảng trắng. Trim chuỗi thông thường; không trim hoặc biến đổi mật khẩu. Từ chối ký tự điều khiển, trừ xuống dòng/tab trong văn bản mô tả. Không cho gửi HTML để thực thi; nội dung được hiển thị như văn bản.

Body tạo/cập nhật chỉ nhận các field đã liệt kê. Field bắt buộc không được thiếu hoặc null. Field tùy chọn có thể thiếu/null, lưu null nếu trống sau trim. PUT là thay toàn bộ field cho phép, field tùy chọn bỏ qua được xóa về null; PATCH ở đây là thao tác nghiệp vụ với các field được quy định, không phải cập nhật tùy ý entity.

### 6.2 Ma trận field đầu vào

| Nhóm | Field | Kiểu và bắt buộc | Quy tắc | Ví dụ hợp lệ / không hợp lệ |
|---|---|---|---|---|
| Đăng ký, hồ sơ | fullName | string, có | 2–100 ký tự sau trim | Nguyễn Văn An / chuỗi rỗng |
| Đăng ký, đăng nhập | email | string, có | Đúng email, tối đa 150; trim và lowercase; duy nhất khi đăng ký | an@example.com / an@ |
| Đăng ký | password | string, có | Đề xuất tối thiểu 8 ký tự và tối đa 72 byte UTF-8 để phù hợp BCrypt; không cắt ngầm | Chuỗi hợp lệ / 7 ký tự |
| Đăng nhập | password | string, có | Không rỗng, không biến đổi; không áp quy tắc độ dài mới để chặn tài khoản cũ | Mật khẩu đã đăng ký / rỗng |
| Đăng ký, hồ sơ | phone | string, có | Bỏ khoảng trắng và dấu gạch; cho một dấu + đầu chuỗi; còn 9–15 chữ số | +84901234567 / abc123 |
| Đăng ký, hồ sơ | address | string, không | Tối đa 500 ký tự | 12 Nguyễn Trãi / trên 500 ký tự |
| Hãng, loại | name | string, có | 1–100 ký tự; duy nhất theo trim và không phân biệt hoa/thường trong từng bảng | Samsung / khoảng trắng |
| Hãng, loại | description | string, không | Tối đa 2.000 ký tự | Mô tả danh mục / vượt giới hạn |
| Loại | defaultWarrantyMonths | integer, có | 0–120, không nhận số thập phân | 12 / -1 |
| Loại | warrantyPolicyNote | string, không | Tối đa 2.000 ký tự | Theo chính sách hãng / vượt giới hạn |
| Thiết bị | brandId, categoryId | integer, có | Số nguyên dương, FK tồn tại | 1 / 0 |
| Thiết bị | deviceName | string, có | 1–150 ký tự | Điện thoại cá nhân / rỗng |
| Thiết bị | model | string, có | 1–100 ký tự | Galaxy A55 / rỗng |
| Thiết bị | serialNumber | string, có | 1–100; trim, uppercase; duy nhất toàn hệ thống | SN-001 / serial trùng |
| Thiết bị | purchaseDate | date, có | YYYY-MM-DD; không sau hôm nay | 2026-01-15 / 2026-02-30 |
| Thiết bị | warrantyEndDate | date, có | YYYY-MM-DD; >= purchaseDate | 2027-01-15 / trước ngày mua |
| Tạo phiếu | deviceId | integer, có | Dương, thuộc khách, không có phiếu đang mở | 12 / thiết bị người khác |
| Tạo phiếu | issueDescription | string, có | 10–5.000 ký tự | Thiết bị không lên nguồn / quá ngắn |
| Tạo phiếu | severity | enum, có | LOW, MEDIUM, HIGH, CRITICAL | HIGH / URGENT |
| Báo giá | inspectionResult | string, có | 10–5.000 ký tự | Mô tả kiểm tra / rỗng |
| Báo giá | rootCause | string, có | 3–2.000 ký tự | Hỏng bộ nguồn / rỗng |
| Báo giá | warrantyStatus | enum, có | IN_WARRANTY hoặc OUT_OF_WARRANTY; áp BR-11 | OUT_OF_WARRANTY / UNKNOWN |
| Báo giá | estimatedCost | decimal, có | 0–9.999.999.999,99; tối đa 2 chữ số thập phân, không tự làm tròn đầu vào | 350000 / -1 |
| Báo giá, phản hồi | note | string, không | Tối đa 2.000 ký tự | Đồng ý sửa theo báo giá / quá dài |
| Phản hồi | action | enum, có | ACCEPT hoặc REJECT | ACCEPT / CANCEL |
| Tiến độ | status | enum, có | COMPLETED hoặc DELIVERED, phải đúng bước | COMPLETED / PENDING |
| Tiến độ | note | string, có | 3–2.000 ký tự | Đã thay nguồn và kiểm tra / rỗng |
| Tìm phiếu | code, customerName | string, không | Tối đa 100 ký tự, trim, rỗng không lọc | REQ-202611 / trên 100 |
| Tìm thiết bị | serialNumber | string, không | Tối đa 100; tìm chứa, không phân biệt hoa/thường | SN- / trên 100 |
| Tìm kiếm | customerId, categoryId | integer, không | Dương; id không có bản ghi khớp trả kết quả rỗng | 1 / -1 |
| Tìm phiếu | status | enum, không | Một trong sáu trạng thái mục 4 | QUOTED / INVALID |
| Phân trang | page, size | integer, không | page>=0, mặc định 0; size 1–100, mặc định 10 | 0,10 / -1,0 |
| Biểu đồ | year | integer, không | 2000–2100; mặc định năm nghiệp vụ hiện tại | 2026 / abc |
| Mọi URL có id | id | integer, có | Số nguyên dương, phù hợp BIGINT | 15 / -2 |

Mã lỗi field chung là VALIDATION_ERROR kèm tên field và thông báo cụ thể. Ví dụ: “Ngày hết hạn bảo hành không được trước ngày mua”, “Chi phí dự kiến không được âm”, “Số serial đã được đăng ký”.

### 6.3 Bất biến dữ liệu

- request.customerId phải bằng device.customerId; khách không thể thay chủ thiết bị.
- PENDING luôn đi với NOT_QUOTED; QUOTED với PENDING_APPROVAL; IN_PROGRESS/COMPLETED/DELIVERED với ACCEPTED; CANCELLED với REJECTED.
- estimatedCost và thông tin kiểm tra null trước báo giá; có đầy đủ sau báo giá. Giá trị 0 khác null.
- completedAt null trước khi sửa xong; không null ở COMPLETED/DELIVERED và không trước createdAt.
- Mọi log có người thực hiện hợp lệ. Không xóa người dùng có lịch sử; vô hiệu hóa tài khoản qua vận hành nếu cần.

## 7 Đặc tả thống kê

| Mã | Chỉ tiêu | Tập dữ liệu và công thức | Không có dữ liệu |
|---|---|---|---|
| KPI-01 | Số yêu cầu từng tháng | Đếm phiếu theo tháng của createdAt sau đổi sang UTC+7 trong năm được chọn; tính mọi trạng thái kể cả từ chối | Đủ 12 tháng, giá trị 0 |
| KPI-02 | Số phiếu hoàn thành | COUNT các phiếu có status thuộc COMPLETED hoặc DELIVERED; một phiếu tính một lần | 0 |
| KPI-03 | Thời gian xử lý trung bình | AVG((completedAt-createdAt) tính bằng giờ) trên phiếu có completedAt khác null | null; UI ghi Chưa có dữ liệu |
| KPI-04 | Tổng chi phí được chấp nhận | SUM(estimatedCost) của phiếu quoteStatus=ACCEPTED; bao gồm đang sửa, sửa xong và bàn giao | 0 |

Tổng quan có thêm totalRequests=COUNT tất cả phiếu. KPI-02 đến KPI-04 và totalRequests lấy toàn bộ thời gian trong phạm vi cơ sở; chọn năm chỉ tác động biểu đồ KPI-01, nhãn UI phải nói rõ. Các chỉ tiêu phải lấy từ cùng một snapshot đọc nhất quán. Tính thời gian bằng độ chính xác gốc, làm tròn hai chữ số ở kết quả hiển thị. Không lấy trung bình của các trung bình tháng.

**Ví dụ nghiệm thu:** Có bốn phiếu: A DELIVERED, ACCEPTED, 200.000 đồng, xử lý 24 giờ; B COMPLETED, ACCEPTED, 300.000 đồng, xử lý 48 giờ; C IN_PROGRESS, ACCEPTED, 100.000 đồng; D CANCELLED, REJECTED, báo giá 400.000 đồng. Kết quả: tổng phiếu 4, hoàn thành 2, trung bình 36 giờ, chi phí chấp nhận 600.000 đồng. Nếu cả bốn được tạo trong tháng 11/2026 thì tháng 11 là 4, các tháng còn lại 0.

**Biên thời gian:** Phiếu tạo 2026-10-31T17:30:00Z thuộc tháng 11 tại UTC+7. Tháng là khoảng nửa mở từ đầu tháng đến trước đầu tháng sau. Khoảng năm cũng áp dụng nguyên tắc này.

## 8 Mô hình dữ liệu

### 8.1 Quan hệ

```text
users 1 ---- N customer_devices
brands 1 ---- N customer_devices
device_categories 1 ---- N customer_devices
customer_devices 1 ---- N repair_requests
users 1 ---- N repair_requests       qua customer_id
users 1 ---- N repair_requests       qua technician_id, có thể null
repair_requests 1 ---- N repair_status_logs
users 1 ---- N repair_status_logs    qua updated_by
```

Thiết kế sử dụng khóa ngoại thật trong PostgreSQL. Sáu bảng dưới đây là dữ liệu nghiệp vụ; kho thu hồi token là dữ liệu bảo mật bổ sung. Ký hiệu NN là NOT NULL; các cột không ghi NN cho phép null.

### 8.2 Từ điển dữ liệu

| Bảng | Cột và kiểu | Ràng buộc và ý nghĩa |
|---|---|---|
| users | id BIGINT | PK tự sinh |
| users | full_name VARCHAR(100), email VARCHAR(150), password_hash VARCHAR(255), phone VARCHAR(20) | NN; email chuẩn hóa duy nhất; hash không trả qua API |
| users | address VARCHAR(500) | Địa chỉ liên hệ tùy chọn |
| users | role VARCHAR(20), is_active BOOLEAN | NN; CUSTOMER mặc định, active=true; CHECK role |
| users | created_at, updated_at TIMESTAMPTZ | NN; server sinh và cập nhật |
| brands | id BIGINT, name VARCHAR(100), description TEXT | id PK; name NN, duy nhất không phân biệt hoa/thường |
| brands | created_at TIMESTAMPTZ | NN, mặc định thời điểm tạo |
| device_categories | id BIGINT, name VARCHAR(100), description TEXT | id PK; name NN, duy nhất không phân biệt hoa/thường |
| device_categories | default_warranty_months INTEGER, warranty_policy_note TEXT | Số tháng NN, CHECK 0–120; ghi chú tùy chọn |
| device_categories | created_at TIMESTAMPTZ | NN |
| customer_devices | id BIGINT, customer_id BIGINT, brand_id BIGINT, category_id BIGINT | PK; các FK NN, ON DELETE RESTRICT |
| customer_devices | device_name VARCHAR(150), model VARCHAR(100), serial_number VARCHAR(100) | NN; serial chuẩn hóa UNIQUE |
| customer_devices | purchase_date DATE, warranty_end_date DATE | NN; CHECK ngày hết hạn >= ngày mua |
| customer_devices | created_at TIMESTAMPTZ | NN |
| repair_requests | id BIGINT, request_code VARCHAR(30) | PK; request_code NN UNIQUE |
| repair_requests | customer_id BIGINT, device_id BIGINT, technician_id BIGINT | Hai cột đầu NN; FK RESTRICT; technician null trước báo giá |
| repair_requests | issue_description TEXT, severity VARCHAR(20) | NN; enum severity có CHECK |
| repair_requests | inspection_result TEXT, root_cause TEXT, warranty_status VARCHAR(20), estimated_cost NUMERIC(12,2) | Null trước báo giá; cost CHECK >=0, trạng thái CHECK theo enum |
| repair_requests | quote_status VARCHAR(20), status VARCHAR(30) | NN; mặc định NOT_QUOTED và PENDING; CHECK enum và tổ hợp hợp lệ |
| repair_requests | created_at, updated_at TIMESTAMPTZ; completed_at TIMESTAMPTZ | Hai cột đầu NN, completed_at null trước hoàn thành |
| repair_status_logs | id BIGINT, request_id BIGINT, updated_by BIGINT | PK và FK NN; giữ tham chiếu lịch sử |
| repair_status_logs | status VARCHAR(30), note TEXT, created_at TIMESTAMPTZ | NN; ghi chú tự sinh nếu sự kiện không có ghi chú nhập tay |
| revoked_tokens | token_hash CHAR(64), expires_at TIMESTAMPTZ | Kho bền vững đề xuất; token_hash PK, expires_at NN; không lưu token rõ |

Quy tắc độ dài TEXT được kiểm tra tại server. updated_by trỏ đến users.id. Nhật ký đầu tiên là PENDING, trạng thái trước đó có thể suy ra từ log trước; chưa bổ sung old_status ở phiên bản cơ sở.

### 8.3 Chỉ mục và toàn vẹn

- UNIQUE email đã chuẩn hóa; UNIQUE LOWER(TRIM(name)) cho từng bảng danh mục; UNIQUE serial_number sau chuẩn hóa; UNIQUE request_code.
- Index customer_devices(customer_id), customer_devices(category_id), repair_requests(customer_id, created_at), repair_requests(status, created_at), repair_status_logs(request_id, created_at, id).
- Partial unique index trên repair_requests(device_id) WHERE status IN ('PENDING','QUOTED','IN_PROGRESS','COMPLETED') để ngăn phiếu mở trùng khi đồng thời.
- Dùng khóa dòng phiếu trong giao dịch báo giá/phản hồi/chuyển trạng thái. Không chỉ kiểm tra trước rồi ghi bằng hai thao tác rời rạc.
- Không cascade xóa hồ sơ nghiệp vụ; không có API xóa phiếu/log. Token bị thu hồi chỉ được dọn sau expiresAt.

### 8.4 Lưu trữ và lịch sử

Giữ toàn bộ dữ liệu nghiệp vụ trong thời gian phát triển và đánh giá học phần, không có tác vụ tự xóa. Không đặt thời hạn lưu trữ pháp lý trong phạm vi đồ án. Trước khi triển khai ngoài học phần phải thống nhất chính sách lưu trữ riêng. Sửa tên danh mục có thể thay nhãn hiển thị trên phiếu cũ nhưng không thay đổi liên kết, báo giá hoặc quyết định đã lưu.

## 9 Đặc tả giao tiếp REST API

### 9.1 Hợp đồng chung

Base path `/api`, JSON UTF-8. API bảo vệ dùng `Authorization: Bearer <token>`. Chỉ `/auth/register` và `/auth/login` công khai. Mọi request body tối đa 64 KiB; body sai JSON trả 400, quá lớn 413, Content-Type khác JSON với request có body trả 415. Các GET không có body.

Path id và mọi field tuân theo mục 6. Các field không có giá trị mặc định tại mục 6 không được tự đoán. Field ngoài DTO trả 400 UNKNOWN_FIELD. Dùng DTO giới hạn field, không bind trực tiếp entity; truy vấn tham số hóa và escape wildcard tìm kiếm. Phản hồi không chứa hash mật khẩu, token người khác, stack trace hoặc câu SQL.

POST tạo mới trả 201; đọc/cập nhật hợp lệ trả 200; xóa danh mục/thiết bị và logout trả 200 với message. Phản hồi thành công trả DTO trực tiếp, không bắt buộc envelope. Bảng endpoint dưới đây xác định actor, đầu vào, đầu ra và side effect; quy tắc chung ở phần này áp dụng cho từng endpoint.

**Giao dịch:** Các ghi nghiệp vụ là nguyên tử. Xung đột UNIQUE trả 409; lỗi giữa giao dịch rollback. GET không thay đổi dữ liệu. PUT dữ liệu thông thường gửi lặp cùng nội dung không tạo bản ghi mới. Endpoint hành động không tự retry: nếu lần đầu thành công và gửi lại, server từ chối do trạng thái hiện tại; không phát sinh log thứ hai. Client phải GET lại khi không biết request trước đã commit hay chưa.

**Giới hạn vận hành đề xuất:** Login/register tối đa 10 lần/phút/IP; API khác tối đa 120 lần/phút/danh tính; vượt ngưỡng 429 với Retry-After. Timeout phía client 15 giây; hết thời gian chờ không chứng minh server đã rollback. GET có thể thử lại một lần; không tự thử lại mutation.

### 9.2 Danh mục endpoint

| Mã | Method và endpoint | Actor và điều kiện | Input | Thành công và tác động | Lỗi nghiệp vụ chính |
|---|---|---|---|---|---|
| API-01 | POST /auth/register | Công khai, email mới | Register | 201 Auth; INSERT users | 400 validation; 409 EMAIL_EXISTS |
| API-02 | POST /auth/login | Công khai, tài khoản hoạt động | Login | 200 Auth; phát token | 401 INVALID_CREDENTIALS |
| API-03 | POST /auth/logout | Người đăng nhập | Không body | 200 Message; INSERT thu hồi token | 401 UNAUTHENTICATED |
| API-04 | GET /users/me | Đã đăng nhập | Không | 200 User; SELECT users | 401 UNAUTHENTICATED |
| API-05 | PUT /users/me | Đã đăng nhập | Profile | 200 User; UPDATE chính users | 400 validation/UNKNOWN_FIELD |
| API-06 | GET /brands | Đã đăng nhập | Không | 200 Brand[]; SELECT brands | 401 UNAUTHENTICATED |
| API-07 | POST /brands | Nhân viên | BrandInput | 201 Brand; INSERT brands | 409 NAME_EXISTS |
| API-08 | PUT /brands/{id} | Nhân viên, hãng tồn tại | id, BrandInput | 200 Brand; UPDATE brands | 404 NOT_FOUND; 409 NAME_EXISTS |
| API-09 | DELETE /brands/{id} | Nhân viên, hãng chưa dùng | id | 200 Message; DELETE brands | 404 NOT_FOUND; 409 RESOURCE_IN_USE |
| API-10 | GET /categories | Đã đăng nhập | Không | 200 Category[]; SELECT categories | 401 UNAUTHENTICATED |
| API-11 | POST /categories | Nhân viên | CategoryInput | 201 Category; INSERT categories | 409 NAME_EXISTS |
| API-12 | PUT /categories/{id} | Nhân viên, loại tồn tại | id, CategoryInput | 200 Category; UPDATE categories | 404 NOT_FOUND; 409 NAME_EXISTS |
| API-13 | DELETE /categories/{id} | Nhân viên, loại chưa dùng | id | 200 Message; DELETE categories | 404 NOT_FOUND; 409 RESOURCE_IN_USE |
| API-14 | GET /devices/my | Khách | Không | 200 Device[] thuộc mình | 403 FORBIDDEN |
| API-15 | POST /devices | Khách, hãng/loại hợp lệ | DeviceInput | 201 Device; INSERT customer_devices | 404 NOT_FOUND; 409 SERIAL_EXISTS |
| API-16 | PUT /devices/{id} | Chủ thiết bị, chưa có phiếu | id, DeviceInput | 200 Device; UPDATE customer_devices | 403 FORBIDDEN; 409 DEVICE_HAS_HISTORY/SERIAL_EXISTS |
| API-17 | DELETE /devices/{id} | Chủ thiết bị, chưa có phiếu | id | 200 Message; DELETE customer_devices | 403 FORBIDDEN; 409 DEVICE_HAS_HISTORY |
| API-18 | GET /devices | Nhân viên | serialNumber, customerId, categoryId tùy chọn | 200 Device[] khớp bộ lọc AND | 400 validation; 403 FORBIDDEN |
| API-19 | POST /repair-requests | Khách, thiết bị của mình, không phiếu mở | CreateRequest | 201 Repair; INSERT repair_requests và logs | 403 FORBIDDEN; 409 OPEN_REQUEST_EXISTS |
| API-20 | GET /repair-requests/my | Khách | status tùy chọn | 200 Repair[] thuộc mình, mới nhất trước | 400 validation; 403 FORBIDDEN |
| API-21 | GET /repair-requests | Nhân viên | code, customerName, categoryId, status, page, size | 200 RepairPage; SELECT có filter | 400 validation; 403 FORBIDDEN |
| API-22 | GET /repair-requests/{id} | Chủ phiếu hoặc nhân viên | id | 200 Repair gồm statusLogs | 403 FORBIDDEN; 404 NOT_FOUND |
| API-23 | PUT /repair-requests/{id}/quote | Nhân viên, PENDING | id, QuoteInput | 200 Repair; UPDATE phiếu, INSERT log | 400 INVALID_STATE; 409 CONCURRENT_UPDATE |
| API-24 | PATCH /repair-requests/{id}/quote-response | Chủ phiếu, QUOTED/PENDING_APPROVAL | id, QuoteDecision | 200 Repair; UPDATE quyết định/trạng thái, INSERT log | 403 FORBIDDEN; 400 INVALID_STATE; 409 CONCURRENT_UPDATE |
| API-25 | PATCH /repair-requests/{id}/status | Nhân viên, đúng bước | id, ProgressInput | 200 Repair; UPDATE trạng thái/completedAt, INSERT log | 400 INVALID_STATE; 409 CONCURRENT_UPDATE |
| API-26 | GET /statistics/overview | Nhân viên | Không | 200 Overview; SELECT tổng hợp | 403 FORBIDDEN |
| API-27 | GET /statistics/monthly | Nhân viên | year tùy chọn | 200 Monthly[12]; SELECT tổng hợp theo năm | 400 validation; 403 FORBIDDEN |

Tất cả endpoint bảo vệ còn có thể trả 401 khi token không hợp lệ, 403 khi sai vai trò, 400 khi sai kiểu/field, 429 khi giới hạn truy cập và 500/503 khi lỗi máy chủ. Với endpoint có id, id hợp lệ nhưng không tồn tại trả 404. Các mutation có body áp dụng thêm 413/415. DELETE là phần P1 theo FR tương ứng.

### 9.3 Schema request

Tên field dùng camelCase, kiểu/bắt buộc/null/trim/giới hạn theo ma trận mục 6. Không có giá trị mặc định ngầm cho các body sau.

| Schema | Các field |
|---|---|
| Register | fullName, email, password, phone bắt buộc; address tùy chọn |
| Login | email, password bắt buộc |
| Profile | fullName, phone bắt buộc; address tùy chọn |
| BrandInput | name bắt buộc; description tùy chọn |
| CategoryInput | name, defaultWarrantyMonths bắt buộc; description, warrantyPolicyNote tùy chọn |
| DeviceInput | brandId, categoryId, deviceName, model, serialNumber, purchaseDate, warrantyEndDate đều bắt buộc |
| CreateRequest | deviceId, issueDescription, severity đều bắt buộc |
| QuoteInput | inspectionResult, rootCause, warrantyStatus, estimatedCost bắt buộc; note tùy chọn |
| QuoteDecision | action bắt buộc; note tùy chọn |
| ProgressInput | status, note đều bắt buộc |

Ví dụ tạo phiếu:

```json
{"deviceId":12,"issueDescription":"Thiết bị không lên nguồn dù đã cắm sạc","severity":"HIGH"}
```

Ví dụ báo giá:

```json
{"inspectionResult":"Đã đo kiểm và xác định bộ nguồn không hoạt động","rootCause":"Hỏng bộ nguồn","warrantyStatus":"OUT_OF_WARRANTY","estimatedCost":350000,"note":"Chi phí bao gồm thay nguồn và công sửa"}
```

### 9.4 Schema response đích

ID là integer dương; datetime là string ISO 8601 có múi giờ; date là string YYYY-MM-DD; enum là string mã mục 4. Cột “nullable” liệt kê đầy đủ field có thể null; các field khác phải có giá trị. Không trả entity JPA trực tiếp.

| Schema | Field và kiểu | Nullable và nguồn |
|---|---|---|
| User | id:integer, fullName:string, email:string, phone:string, address:string, role:enum | address; lấy từ users, không có passwordHash |
| Auth | token:string, tokenType:string, user:User | Không; token phát hành, tokenType=Bearer, user từ tài khoản xác thực |
| Message | message:string | Không; thông báo kết quả từ server |
| Brand | id:integer, name:string, description:string | description; brands |
| Category | id:integer, name:string, description:string, defaultWarrantyMonths:integer, warrantyPolicyNote:string | description, warrantyPolicyNote; device_categories |
| Device | id:integer, customerId:integer, brandId:integer, brandName:string, categoryId:integer, categoryName:string, deviceName:string, model:string, serialNumber:string, purchaseDate:date, warrantyEndDate:date | Không; thiết bị và join hãng/loại |
| Repair | id:integer, requestCode:string, customer:User, device:Device, technicianId:integer, issueDescription:string, severity:enum, inspectionResult:string, rootCause:string, warrantyStatus:enum, estimatedCost:decimal, quoteStatus:enum, status:enum, createdAt:datetime, updatedAt:datetime, completedAt:datetime, statusLogs:Log[] | technicianId, inspectionResult, rootCause, warrantyStatus, estimatedCost trước báo giá; completedAt trước hoàn thành; lấy phiếu và liên kết |
| Log | id:integer, status:enum, note:string, updatedBy:integer, updatedByName:string, createdAt:datetime | Không; repair_status_logs join người thực hiện |
| RepairPage | content:Repair[], totalElements:integer, totalPages:integer, number:integer, size:integer | Không; number là page từ 0; số trang CEIL(totalElements/size), rỗng là 0 |
| Overview | totalRequests:integer, completedRequests:integer, avgProcessingHours:decimal, totalAcceptedCost:decimal | avgProcessingHours null nếu chưa hoàn thành; công thức mục 7 |
| Monthly | month:integer, requestCount:integer | Không; month 1–12; danh sách trả theo tháng tăng dần |

Response danh sách Repair có thể dùng statusLogs=[] để tránh tải toàn bộ timeline; chi tiết API-22 phải trả đầy đủ. Không được hiểu mảng rỗng trong danh sách là phiếu không có lịch sử. Schema này là hợp đồng đích; việc đặt tên field khác trong DTO hiện có cần được đồng bộ khi triển khai, không mặc nhiên coi đã tương thích hoàn toàn.

### 9.5 Phản hồi lỗi

```json
{
  "timestamp":"2026-11-29T09:30:00+07:00",
  "status":409,
  "error":"SERIAL_EXISTS",
  "message":"Số serial đã được đăng ký",
  "fieldErrors":{"serialNumber":"Số serial đã được đăng ký"}
}
```

timestamp:string do server tạo; status:integer HTTP; error:string mã ổn định; message:string tiếng Việt; fieldErrors:object ánh xạ field sang thông báo, rỗng nếu lỗi không gắn field. Không trả null cho các field cấp cao.

| HTTP | Mã | Tình huống và thông báo |
|---|---|---|
| 400 | VALIDATION_ERROR | Field sai: trả cụ thể tại fieldErrors |
| 400 | UNKNOWN_FIELD | Dữ liệu chứa trường không được phép cập nhật |
| 400 | INVALID_STATE | Không thể thực hiện thao tác ở trạng thái hiện tại |
| 401 | INVALID_CREDENTIALS | Email hoặc mật khẩu không đúng |
| 401 | UNAUTHENTICATED | Phiên đăng nhập không hợp lệ hoặc đã hết hạn |
| 403 | FORBIDDEN | Bạn không có quyền thực hiện thao tác này |
| 404 | NOT_FOUND | Không tìm thấy dữ liệu yêu cầu |
| 409 | EMAIL_EXISTS / SERIAL_EXISTS / NAME_EXISTS | Email / Số serial / Tên danh mục đã tồn tại |
| 409 | RESOURCE_IN_USE / DEVICE_HAS_HISTORY | Dữ liệu đang được sử dụng hoặc thiết bị đã có lịch sử yêu cầu |
| 409 | OPEN_REQUEST_EXISTS | Thiết bị đang có yêu cầu chưa kết thúc |
| 409 | CONCURRENT_UPDATE | Dữ liệu vừa được cập nhật, vui lòng tải lại |
| 413 | PAYLOAD_TOO_LARGE | Dữ liệu gửi vượt kích thước cho phép |
| 415 | UNSUPPORTED_MEDIA_TYPE | Định dạng dữ liệu phải là JSON |
| 429 | RATE_LIMITED | Quá nhiều yêu cầu, vui lòng thử lại sau |
| 500 | INTERNAL_ERROR | Không thể xử lý yêu cầu, vui lòng thử lại |
| 503 | SERVICE_UNAVAILABLE | Hệ thống tạm thời chưa sẵn sàng |

Lỗi quyền được xử lý trước khi trả nội dung nghiệp vụ. Lỗi máy chủ được log bằng mã tương quan để tra cứu, không lộ cấu trúc nội bộ cho người dùng. API mất kết nối cơ sở dữ liệu không được trả thành công hoặc trả danh sách rỗng giả.

## 10 Đặc tả giao diện

### 10.1 Bố cục và hành vi chung

Giao diện tiếng Việt gồm thanh điều hướng theo vai trò, vùng nội dung và menu hồ sơ/đăng xuất. Máy tính dùng bảng; trên màn hình hẹp cho cuộn bảng hoặc chuyển sang thẻ mà vẫn đọc đủ dữ liệu. Trường bắt buộc có nhãn, lỗi hiển thị gần trường; không chỉ dùng màu để báo trạng thái.

Mỗi màn hình có loading, empty, error và success. Loading khóa nút gửi để tránh bấm lặp; error giữ nội dung biểu mẫu và cho thử lại; success hiện kết quả từ server. Khi 401, xóa dữ liệu riêng tư khỏi bộ nhớ và đưa về đăng nhập; 403 hiển thị không có quyền; 409 giữ dữ liệu nhập và yêu cầu tải bản mới trước khi xác nhận lại. Không hiển thị thành công chỉ vì người dùng đã bấm nút.

### 10.2 Danh mục màn hình

| Mã | Màn hình và bố cục | Thành phần chính | Tương tác và trạng thái riêng |
|---|---|---|---|
| UI-01 | Đăng ký, form giữa trang | Họ tên, email, mật khẩu/xác nhận, điện thoại, địa chỉ | Lỗi dưới field; báo email trùng; giữ thông tin hợp lệ |
| UI-02 | Đăng nhập, form giữa trang | Email, mật khẩu, nút đăng nhập, liên kết đăng ký | Thông báo sai đăng nhập chung; chuyển trang theo role |
| UI-03 | Hồ sơ, form và thông tin tài khoản | Họ tên, điện thoại, địa chỉ; email/role chỉ đọc | Lưu, khôi phục dữ liệu chưa lưu; lỗi validation |
| UI-04 | Thiết bị của tôi, bảng và form thêm/sửa | Tên, hãng, loại, model, serial, ngày mua, hạn bảo hành; nút tạo phiếu | Danh mục lấy từ API; empty có nút đăng ký; khóa sửa/xóa khi có lịch sử |
| UI-05 | Gửi yêu cầu, form kèm tóm tắt thiết bị | Select thiết bị, mô tả lỗi, mức độ | Thiết bị có phiếu mở không chọn được; thành công mở phiếu mới |
| UI-06 | Yêu cầu của tôi, bộ lọc và danh sách | Mã, thiết bị, ngày gửi, trạng thái, báo giá nếu có | Lọc trạng thái; mở chi tiết; empty giải thích chưa có yêu cầu |
| UI-07 | Chi tiết khách, các khối thông tin và timeline | Thiết bị, lỗi, kiểm tra, bảo hành, giá, quyết định, lịch sử | Chỉ hiện Đồng ý/Từ chối khi QUOTED; hộp xác nhận mã và giá |
| UI-08 | Hãng và loại, hai tab bảng/form | Hãng: tên/mô tả; loại: tên/mô tả/tháng/chính sách | Thêm, sửa; xác nhận xóa nếu hỗ trợ; lỗi trùng/đang dùng |
| UI-09 | Tra cứu thiết bị nhân viên | Serial, customerId, loại; bảng thiết bị và chủ sở hữu | Nút tìm/xóa bộ lọc; kết hợp AND; không cho sửa chủ thiết bị |
| UI-10 | Tra cứu phiếu nhân viên | Mã, tên khách, loại, trạng thái; bảng mã/khách/thiết bị/mức độ/ngày/trạng thái | Phân trang server; giữ bộ lọc khi quay về; đổi filter về trang đầu |
| UI-11 | Chi tiết nhân viên | Hồ sơ khách, thiết bị, lỗi, form kiểm tra/báo giá, tiến độ, timeline | PENDING mới lập giá; QUOTED chờ khách; IN_PROGRESS/COMPLETED hiện bước tiếp theo |
| UI-12 | Dashboard nhân viên | Thẻ tổng phiếu, hoàn thành, giờ trung bình, tổng chi phí; biểu đồ cột 12 tháng | Chọn năm chỉ đổi biểu đồ; 0 khác chưa có dữ liệu; nêu đơn vị giờ/VND |
| UI-13 | Không có quyền hoặc không tìm thấy | Thông báo và nút về trang phù hợp | Không hiển thị thông tin tài nguyên bị chặn |

Bảng phiếu sắp xếp cố định theo quy tắc FR-14; không cần sort tương tác ở phiên bản cơ sở. Danh mục và danh sách thiết bị có thể trả toàn bộ trong quy mô học phần; cần phân trang nếu mở rộng quy mô. Chưa có thiết kế tham chiếu bắt buộc; ưu tiên nhất quán nhãn, nút và trạng thái trong toàn hệ thống.

## 11 Yêu cầu phi chức năng

| Mã | Yêu cầu đo được | Cách nghiệm thu |
|---|---|---|
| NFR-01 | Mật khẩu dùng BCrypt; không lưu/ghi log/trả mật khẩu rõ hoặc hash | Kiểm tra DB, response, log và luồng xác thực |
| NFR-02 | Token hết hạn/thu hồi bị chặn; thu hồi tồn tại qua restart đến hạn hết hiệu lực | Dùng lại token sau logout và sau restart đều nhận 401 |
| NFR-03 | Kiểm tra quyền tại server trên cả danh sách, chi tiết và mutation | Gọi trực tiếp API bằng hai tài khoản khách và một nhân viên |
| NFR-04 | Unique serial và giao dịch phiếu/log vẫn đúng khi đồng thời | Gửi ít nhất hai request cùng lúc và kiểm tra số bản ghi |
| NFR-05 | Không nối chuỗi SQL từ input; mô tả không thực thi HTML/JS | Kiểm thử tìm kiếm đặc biệt và chuỗi script hiển thị như văn bản |
| NFR-06 | HTTPS khi triển khai có truy cập mạng; CORS chỉ origin cho phép; secret qua biến môi trường | Kiểm tra cấu hình; không đưa secret thật vào Git |
| NFR-07 | Mục tiêu P95 API thường <=2 giây, thống kê <=3 giây với 20 người dùng đồng thời và 10.000 phiếu | Đo trên môi trường kiểm thử ghi rõ cấu hình; chưa coi là số liệu đã đạt |
| NFR-08 | Không mất phiếu/log sau restart; backup trước migration và demo quan trọng | Khôi phục một bản backup sang DB thử và đối chiếu dữ liệu |
| NFR-09 | Hoạt động trên Chrome/Edge máy tính; màn hình 375 px không che nút chính | Kiểm tra đăng ký, tạo phiếu, duyệt báo giá và tra cứu |
| NFR-10 | Biểu mẫu có label, thao tác bằng bàn phím, focus rõ, thông báo lỗi bằng chữ | Kiểm tra Tab/Enter và đọc lỗi từng field |
| NFR-11 | Controller chỉ nhận/trả dữ liệu, nghiệp vụ tập trung Service; DTO không lộ entity nhạy cảm | Review mã nguồn và thử bổ sung một bộ lọc |
| NFR-12 | Log có thời điểm, mức độ, requestId và người thao tác khi phù hợp, không có mật khẩu/token rõ | Đối chiếu một giao dịch và một lỗi từ log đến bản ghi |

Mục tiêu hiệu năng là ngưỡng đề xuất, không phải cam kết vận hành thực tế. Không yêu cầu hệ thống phân tán hoặc SLA uptime cho bài học phần. Với JWT lưu ở trình duyệt, phải giới hạn lưu dữ liệu nhạy cảm và phòng XSS; thay đổi sang cookie HttpOnly cần thiết kế bổ sung CSRF tương ứng.

## 12 Tiêu chí nghiệm thu và kịch bản kiểm thử

Mỗi dòng là một kịch bản Given–When–Then. TC là mã kiểm thử truy vết, tất cả chưa có kết quả chạy. Các kịch bản có thể triển khai bằng kiểm thử tự động hoặc thực hiện qua UI/API và ghi minh chứng. Nhóm chức năng P0 phải đạt toàn bộ ca liên quan trước nghiệm thu; P1 áp dụng nếu triển khai sửa/xóa.

| Mã | Given điều kiện | When hành động | Then kết quả mong đợi |
|---|---|---|---|
| TC-01A | Email mới, thông tin hợp lệ | Đăng ký | 201; CUSTOMER; DB chỉ lưu hash |
| TC-01B | Email đã có dưới chữ thường | Đăng ký email cùng nội dung khác hoa/thường | 409; không thêm tài khoản |
| TC-01C | Người đăng ký gửi role=TECHNICIAN | Gọi API trực tiếp | 400 UNKNOWN_FIELD; không tạo nhân viên |
| TC-02A | Tài khoản hoạt động, đúng mật khẩu | Đăng nhập | Token hợp lệ và giao diện đúng role |
| TC-02B | Token hết hạn | Đọc /users/me | 401 và yêu cầu đăng nhập lại |
| TC-02C | Email hoặc mật khẩu sai | Đăng nhập | 401, thông báo chung, không cấp token |
| TC-03A | Token đang hợp lệ | Logout rồi dùng lại token | Logout thành công; request sau 401 |
| TC-03B | Token đã logout, chưa hết hạn | Restart server rồi dùng token | Vẫn 401 |
| TC-03C | Không kết nối được server | Bấm logout | Không tuyên bố đã thu hồi thành công; cho thử lại |
| TC-04A | Khách đăng nhập | Sửa điện thoại hợp lệ | Hồ sơ mình cập nhật; hồ sơ khác không đổi |
| TC-04B | Họ tên có 101 ký tự | Lưu hồ sơ | 400 tại fullName; dữ liệu cũ giữ nguyên |
| TC-04C | Body hồ sơ có role | Lưu hồ sơ | 400; vai trò không đổi |
| TC-05A | Nhân viên và tên hãng mới | Thêm rồi sửa mô tả hãng | Thành công; đọc lại đúng dữ liệu |
| TC-05B | Đã có hãng Samsung | Thêm tên “ samsung ” | 409; không tạo trùng |
| TC-05C | Khách hàng đăng nhập | Gọi API thêm hãng | 403 |
| TC-06A | Nhân viên, loại mới | Tạo loại bảo hành 12 tháng | Thành công; có mô tả/chính sách |
| TC-06B | Số tháng lần lượt 0, 120, 121 | Gửi ba yêu cầu | 0 và 120 hợp lệ; 121 bị 400 |
| TC-06C | Loại đang có thiết bị sử dụng | Xóa loại | 409; thiết bị và loại còn nguyên |
| TC-07A | Khách và serial mới | Đăng ký đầy đủ thiết bị | 201; chủ sở hữu từ token |
| TC-07B | Hai khách gửi “ sn-001 ” và “SN-001” đồng thời | Tạo thiết bị | Chỉ một thành công; một 409 |
| TC-07C | Ngày hết hạn trước ngày mua | Đăng ký thiết bị | 400 tại warrantyEndDate |
| TC-08A | Khách có hai thiết bị | Tải /devices/my | Chỉ hai thiết bị của mình |
| TC-08B | Thiết bị đã có phiếu kể cả kết thúc | Sửa thông tin định danh hoặc xóa | 409; lịch sử giữ nguyên |
| TC-08C | Thiết bị của khách B | Khách A cập nhật id của B | 403; dữ liệu B không đổi |
| TC-09A | Thiết bị của khách không có phiếu mở | Gửi yêu cầu | 201; mã duy nhất, PENDING, NOT_QUOTED, một log |
| TC-09B | Hai thao tác đồng thời trên cùng thiết bị | Gửi hai phiếu | Chỉ một phiếu mở; request còn lại 409 |
| TC-09C | deviceId thuộc người khác | Gửi yêu cầu | 403; không thêm phiếu/log |
| TC-10A | Chủ phiếu hợp lệ | Xem chi tiết | Thấy thiết bị, báo giá nếu có, timeline đúng thứ tự |
| TC-10B | Phiếu chưa báo giá | Xem chi tiết | “Chưa có báo giá”, không nhầm thành báo giá 0 |
| TC-10C | Phiếu thuộc khách B | Khách A đoán id và mở | 403; không lộ nội dung |
| TC-11A | PENDING, kiểm tra hợp lệ | Nhân viên phát hành báo giá | QUOTED/PENDING_APPROVAL, lưu nhân viên và log |
| TC-11B | Bảo hành áp dụng, chi phí 0 | Phát hành báo giá | Hợp lệ; vẫn phải chờ khách đồng ý |
| TC-11C | Phiếu đã QUOTED | Nhân viên gửi giá mới | Bị từ chối; giá đã phát hành không đổi |
| TC-12A | QUOTED, chủ phiếu | ACCEPT | IN_PROGRESS/ACCEPTED; log đúng khách; KPI chi phí tăng |
| TC-12B | QUOTED, hai quyết định đồng thời | ACCEPT và REJECT | Chỉ một commit; quyết định không bị ghi đè |
| TC-12C | QUOTED, chủ phiếu | REJECT rồi nhân viên cố sửa | CANCELLED/REJECTED; cập nhật sửa bị chặn; không tính chi phí |
| TC-13A | IN_PROGRESS | Ghi sửa xong rồi bàn giao đúng bước | COMPLETED rồi DELIVERED; completedAt giữ nguyên khi bàn giao |
| TC-13B | Phiếu COMPLETED đã có completedAt | Gửi COMPLETED lần nữa | Bị từ chối; không ghi log lặp hoặc thay thời gian |
| TC-13C | Phiếu QUOTED chưa duyệt | Chuyển COMPLETED | 400; không thay trạng thái |
| TC-14A | Có phiếu khớp cả bốn filter | Tìm theo mã, khách, loại, trạng thái | Chỉ trả bản ghi khớp AND; phân trang đúng |
| TC-14B | Không có bản ghi khớp | Tìm kiếm | 200, content rỗng, totalElements=0 |
| TC-14C | page=-1 hoặc size=101 | Tra cứu | 400, không thực hiện truy vấn không giới hạn |
| TC-15A | Bộ bốn phiếu ví dụ mục 7 | Xem tổng quan | 4 tổng, 2 hoàn thành, 36 giờ, 600.000 đồng |
| TC-15B | Không có phiếu và chọn năm hợp lệ | Xem thống kê | Số đếm/tổng tiền 0, trung bình null, đủ 12 tháng 0 |
| TC-15C | Khách đăng nhập | Gọi API thống kê | 403 |
| TC-16A | Phiếu và log có thể lưu | Chuyển trạng thái hợp lệ | Cả phiếu và đúng một log cùng commit |
| TC-16B | Hai nhân viên cùng lập báo giá | Gửi đồng thời | Một báo giá thắng; một 409; không có hai log phát hành |
| TC-16C | Mô phỏng lỗi khi INSERT log | Cập nhật phiếu | Rollback cả thay đổi phiếu; không trả thành công |

### 12.1 Ca kiểm thử bổ sung

| Mã | Given và When | Then |
|---|---|---|
| TC-SEC-01 | Mô tả chứa script; mở lại chi tiết | Không thực thi mã; hiển thị văn bản an toàn |
| TC-SEC-02 | Nhập dấu nháy, %, _ vào bộ lọc | Không lỗi SQL, không vượt phạm vi hoặc wildcard ngoài ý muốn |
| TC-SEC-03 | Thu thập mọi response tài khoản/phiếu và log | Không lộ passwordHash, mật khẩu hoặc token người khác |
| TC-API-01 | Body thiếu required, null, sai kiểu và có field lạ | 400, thông báo cụ thể, không ghi dữ liệu |
| TC-API-02 | Body >64 KiB hoặc Content-Type sai | 413 hoặc 415 tương ứng |
| TC-API-03 | Mutation bị timeout ở client | Client không tự gửi lại; GET đối chiếu kết quả trước thao tác tiếp |
| TC-DATE-01 | Ngày báo giá đúng ngày hết bảo hành | Cho xác nhận IN_WARRANTY nếu đáp ứng phạm vi bảo hành |
| TC-DATE-02 | Đã qua ngày hết bảo hành | Không cho xác nhận IN_WARRANTY |
| TC-DATE-03 | createdAt=2026-10-31T17:30:00Z | Được đếm trong tháng 11/2026 |
| TC-DATE-04 | Gợi ý ngày mua 31/01 cộng một tháng | Ngày gợi ý là ngày cuối tháng 2 tương ứng năm |
| TC-PERF-01 | 10.000 phiếu, 20 người đồng thời, thực hiện API chính | P95 trong ngưỡng NFR-07, không sai dữ liệu |
| TC-UI-01 | Màn hình 375 px, thao tác bằng bàn phím | Đọc được nội dung và thao tác nút chính, lỗi có nhãn rõ |

### 12.2 Điều kiện hoàn thành

Hoàn thành các FR P0; đạt kiểm thử nghiệp vụ, quyền sở hữu, logout, ràng buộc serial, chuyển trạng thái và thống kê. Không còn lỗi làm sai tiền, mất lịch sử hoặc lộ dữ liệu khách khác. Tài liệu API, schema và UI phải đồng bộ với hợp đồng cuối cùng. Có dữ liệu mẫu, hướng dẫn chạy, minh chứng kết quả thực tế và bản phân công do nhóm điền; không dùng bảng kỳ vọng trên để thay cho biên bản kiểm thử.

## 13 Ma trận truy vết

| Nguồn đề | FR | API | UI | Bảng chính | Kiểm thử |
|---|---|---|---|---|---|
| SRC-01, SRC-08 | FR-01 đến FR-04 | API-01 đến API-05 | UI-01 đến UI-03 | users, revoked_tokens | TC-01A đến TC-04C |
| SRC-02 | FR-05, FR-06 | API-06 đến API-13 | UI-08 | brands, device_categories | TC-05A đến TC-06C |
| SRC-03 | FR-07, FR-08 | API-14 đến API-18 | UI-04, UI-09 | customer_devices | TC-07A đến TC-08C |
| SRC-04 | FR-09 | API-19 | UI-05 | repair_requests, repair_status_logs | TC-09A đến TC-09C |
| SRC-01, SRC-06 | FR-10 | API-20, API-22 | UI-06, UI-07, UI-11 | Phiếu, thiết bị, users, logs | TC-10A đến TC-10C |
| SRC-05 | FR-11, FR-12 | API-23, API-24 | UI-07, UI-11 | repair_requests, repair_status_logs | TC-11A đến TC-12C |
| SRC-06 | FR-13 | API-25 | UI-07, UI-11 | repair_requests, repair_status_logs | TC-13A đến TC-13C |
| SRC-07 | FR-14, FR-15 | API-20, API-21, API-26, API-27 | UI-06, UI-10, UI-12 | Phiếu và liên kết | TC-14A đến TC-15C |
| SRC-08 | FR-16, NFR | Mọi API ghi liên quan | Mọi UI liên quan | Phiếu, log, các ràng buộc DB | TC-16A đến TC-16C và ca bổ sung |

## 14 Tích hợp triển khai và dữ liệu thử

### 14.1 Tích hợp nội bộ

React gọi Spring Boot theo REST/JSON, xử lý đồng bộ theo thao tác người dùng. Spring Boot truy cập PostgreSQL bằng JPA/JDBC. Không có tích hợp bên thứ ba trong phạm vi cơ sở; không có đồng bộ hai chiều, message queue hoặc tác vụ gửi thông báo ra ngoài. GET khi lỗi được thử lại có giới hạn; mutation phải kiểm tra kết quả trước khi gửi lại.

### 14.2 Môi trường

Môi trường local dự kiến dùng frontend `http://localhost:5173`, API `http://localhost:8080/api`, PostgreSQL cổng 5432. Đây là cấu hình phát triển trong tài liệu dự án, không phải khẳng định các dịch vụ đang chạy. Phiên bản dependency cụ thể phải khóa trong package-lock và pom; chọn phiên bản tương thích đã kiểm thử, không tự nâng phiên bản trước buổi thi.

### 14.3 Migration

Schema đích cần migration có phiên bản: sáu bảng nghiệp vụ, constraints/index, kho thu hồi token, chuẩn hóa email/serial/tên danh mục, điều chỉnh kiểu thời điểm khi áp dụng UTC. Trước khi thêm UNIQUE phải kiểm tra dữ liệu trùng; không tự gộp hoặc xóa thiết bị/phiếu của khách. Trước khi đổi TIMESTAMP sang TIMESTAMPTZ phải xác định múi giờ của dữ liệu cũ để tránh dịch sai thời điểm.

Thử migration trên bản sao dữ liệu; backup trước khi chạy môi trường chính. Nếu migration lỗi thì rollback giao dịch khi khả thi; nếu đã commit thay đổi không tương thích, khôi phục bản backup và phiên bản ứng dụng tương ứng. Không dùng tự cập nhật schema như phương án duy nhất để bảo toàn dữ liệu có thật.

### 14.4 Dữ liệu kiểm thử

Tạo tối thiểu hai khách, hai nhân viên, ba hãng, ba loại, thiết bị còn/hết bảo hành, các phiếu ở cả sáu trạng thái và bộ bốn phiếu chuẩn mục 7. Có serial/email trùng khác hoa/thường để kiểm tra chuẩn hóa; có thời điểm sát ranh giới tháng. Tài khoản và mật khẩu mẫu chỉ dùng môi trường demo; mật khẩu seed phải băm và không tái sử dụng làm secret triển khai.

### 14.5 Chuẩn bị phần mở rộng tại phòng thi

Các hướng mở rộng phù hợp: thêm lọc mức độ/ngày gửi, thêm thống kê theo hãng, thêm đánh giá sau bàn giao. Mỗi thay đổi cần cập nhật đồng bộ DTO, Service, API, UI, schema nếu có và ít nhất một ca đúng cùng một ca bị từ chối. Không làm mất kiểm tra quyền sở hữu hoặc quy tắc chuyển trạng thái để rút ngắn thời gian.

## 15 Đối chiếu với dự án hiện có

SRS quy định yêu cầu đích; việc đọc mã nguồn/tài liệu không thay cho kiểm thử chạy ứng dụng. Dự án hiện có đã có React, Spring Boot, PostgreSQL, sáu bảng nghiệp vụ và các nhóm endpoint tương ứng. Các tài liệu tham chiếu nội bộ là README.md, ARCHITECTURE.md, AGENT.md, database/schema.sql và controller/DTO trong backend.

| Hạng mục | Kết quả đối chiếu tài liệu | Việc cần xử lý khi triển khai SRS |
|---|---|---|
| Phạm vi endpoint | Controller hiện có bao phủ 27 tổ hợp method/path trong danh mục này | Đối chiếu thêm schema response, validation và mã lỗi; không chỉ đếm endpoint |
| Trạng thái | Sáu trạng thái và luồng khách ACCEPT → IN_PROGRESS phù hợp tài liệu dự án | Giữ nhất quán nhãn hiển thị, điều kiện và nhật ký |
| Cơ sở dữ liệu | schema.sql hiện có sáu bảng, TIMESTAMP và một số cascade delete | SRS đích dùng thời điểm có múi giờ và hạn chế xóa lịch sử; cần migration nếu áp dụng |
| Chính sách mật khẩu | DTO hiện có đặt giới hạn 6–100 ký tự | SRS đề xuất 8 ký tự và giới hạn byte BCrypt cho đăng ký mới; cần đồng bộ UI/server |
| Ràng buộc đồng thời | Schema được đọc chưa có partial unique index cho phiếu mở | Bổ sung ràng buộc và khóa giao dịch, kiểm thử cạnh tranh |
| Thu hồi JWT | TokenBlacklistService hiện lưu danh sách thu hồi bằng ConcurrentHashMap trong bộ nhớ | Danh sách mất khi restart; cần kho thu hồi bền vững để đạt NFR-02 |
| DTO và lỗi | DTO hiện có là điểm khởi đầu | Các response schema đích và error code mục 9 cần đồng bộ, chưa tuyên bố đã đạt |
| Tài liệu liên quan | Không tìm thấy elicitation_notes, user_stories hoặc OpenAPI dạng tệp trong phạm vi đã kiểm tra | Không có nguồn đã phê duyệt khác để ghi đè đề bài; chưa thực hiện sync với OpenAPI runtime |

Không thay đổi mã nguồn hoặc cơ sở dữ liệu trong quá trình viết SRS này. Những bổ sung về giới hạn field, chống cạnh tranh, thu hồi bền vững và lịch sử là yêu cầu triển khai đề xuất, không phải tuyên bố về tính năng đã có.

## 16 Phụ lục

### 16.1 Thuật ngữ

| Thuật ngữ | Ý nghĩa |
|---|---|
| SRS | Đặc tả yêu cầu phần mềm |
| FR | Yêu cầu chức năng |
| NFR | Yêu cầu phi chức năng |
| BR | Quy tắc nghiệp vụ |
| AC | Tiêu chí chấp nhận, thể hiện bằng Given–When–Then tại mục 12 |
| Phiếu hoặc yêu cầu sửa chữa | Một lần khách yêu cầu xử lý lỗi cho một thiết bị |
| Báo giá | Kết quả kiểm tra kèm số tiền cần khách chấp nhận |
| Serial | Số định danh thiết bị, duy nhất toàn hệ thống |
| JWT | Token dùng xác thực phiên truy cập API |
| RBAC | Phân quyền dựa trên vai trò |
| IDOR | Truy cập trái phép tài nguyên bằng cách thay hoặc đoán id |
| Transaction | Giao dịch ghi dữ liệu toàn bộ thành công hoặc toàn bộ rollback |
| P95 | Mức thời gian mà 95% request trong mẫu đo không vượt quá |

### 16.2 Nguồn yêu cầu

Nguồn chính là nội dung yêu cầu chung và Đề 16 do người dùng cung cấp trong cuộc trao đổi, cùng quyết định sử dụng React + Java Spring Boot + PostgreSQL. Các ASM và giới hạn kỹ thuật cụ thể được đánh dấu là đề xuất trong tài liệu. Không có yêu cầu về tiêu chuẩn SRS chính thức hoặc chứng nhận tuân thủ tiêu chuẩn bên ngoài.

### 16.3 Lịch sử phiên bản

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 1.0 | 29/11/2026 | Đặc tả phạm vi đề 16, 16 nhóm chức năng, 27 endpoint, 13 màn hình, dữ liệu, quy tắc, thống kê và tiêu chí nghiệm thu |
