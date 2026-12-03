package com.warranty.system.config;

import com.warranty.system.entity.*;
import com.warranty.system.entity.enums.*;
import com.warranty.system.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.warranty.system.service.RequestCodes;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final BrandRepository brandRepository;
    private final DeviceCategoryRepository categoryRepository;
    private final CustomerDeviceRepository deviceRepository;
    private final RepairRequestRepository requestRepository;
    private final RepairStatusLogRepository logRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }
        log.info("Đang khởi tạo dữ liệu mẫu cho Hệ thống Quản lý Bảo hành & Sửa chữa (Đề 16)...");

        User tech = userRepository.save(User.builder()
                .fullName("Nguyễn Minh Quân (KTV)")
                .email("tech@techcare.vn")
                .passwordHash(passwordEncoder.encode("123456"))
                .phone("0912345678")
                .address("Trung tâm Bảo hành TechCare, Cầu Giấy, Hà Nội")
                .role(Role.TECHNICIAN)
                .build());

        User cust1 = userRepository.save(User.builder()
                .fullName("Trần Thị Lan Anh")
                .email("khach1@gmail.com")
                .passwordHash(passwordEncoder.encode("123456"))
                .phone("0987654321")
                .address("120 Nguyễn Trãi, Thanh Xuân, Hà Nội")
                .role(Role.CUSTOMER)
                .build());

        User cust2 = userRepository.save(User.builder()
                .fullName("Lê Hoàng Nam")
                .email("khach2@gmail.com")
                .passwordHash(passwordEncoder.encode("123456"))
                .phone("0905112233")
                .address("45 Kim Mã, Ba Đình, Hà Nội")
                .role(Role.CUSTOMER)
                .build());

        Brand apple = brandRepository.save(Brand.builder().name("Apple").description("Thiết bị di động và máy tính Apple Inc.").build());
        Brand dell = brandRepository.save(Brand.builder().name("Dell").description("Laptop doanh nhân, máy trạm Dell Technologies.").build());
        Brand samsung = brandRepository.save(Brand.builder().name("Samsung").description("Điện thoại Galaxy và màn hình Samsung.").build());
        Brand canon = brandRepository.save(Brand.builder().name("Canon").description("Máy in laser và thiết bị văn phòng Canon.").build());

        DeviceCategory phoneCat = categoryRepository.save(DeviceCategory.builder()
                .name("Điện thoại thông minh")
                .description("Smartphone iOS và Android chính hãng")
                .defaultWarrantyMonths(12)
                .warrantyPolicyNote("Bảo hành 12 tháng lỗi nhà sản xuất; không áp dụng rơi vỡ, vào nước.")
                .build());

        DeviceCategory laptopCat = categoryRepository.save(DeviceCategory.builder()
                .name("Máy tính xách tay")
                .description("Laptop văn phòng, kỹ thuật và đồ họa")
                .defaultWarrantyMonths(24)
                .warrantyPolicyNote("Bảo hành 24 tháng thân máy, 12 tháng pin và adapter chính hãng.")
                .build());

        DeviceCategory printerCat = categoryRepository.save(DeviceCategory.builder()
                .name("Máy in văn phòng")
                .description("Máy in laser đen trắng và máy in phun đa năng")
                .defaultWarrantyMonths(12)
                .warrantyPolicyNote("Bảo hành 12 tháng cụm sấy, bo mạch; không bảo hành mực tiêu hao.")
                .build());

        CustomerDevice d1 = deviceRepository.save(CustomerDevice.builder()
                .customer(cust1).brand(apple).category(phoneCat)
                .deviceName("iPhone 15 Pro Max 256GB")
                .model("A3106")
                .serialNumber("SN-IP15PM-2026001")
                .purchaseDate(LocalDate.now(BusinessTime.ZONE).minusMonths(4))
                .warrantyEndDate(LocalDate.now(BusinessTime.ZONE).plusMonths(8))
                .build());

        CustomerDevice d2 = deviceRepository.save(CustomerDevice.builder()
                .customer(cust1).brand(dell).category(laptopCat)
                .deviceName("Dell XPS 13 Plus 9320")
                .model("XPS-9320-I7")
                .serialNumber("SN-DELL-9320042")
                .purchaseDate(LocalDate.now(BusinessTime.ZONE).minusMonths(26))
                .warrantyEndDate(LocalDate.now(BusinessTime.ZONE).minusMonths(2))
                .build());

        CustomerDevice d3 = deviceRepository.save(CustomerDevice.builder()
                .customer(cust2).brand(samsung).category(phoneCat)
                .deviceName("Samsung Galaxy S24 Ultra")
                .model("SM-S928B")
                .serialNumber("SN-SS-S24U-8812")
                .purchaseDate(LocalDate.now(BusinessTime.ZONE).minusMonths(6))
                .warrantyEndDate(LocalDate.now(BusinessTime.ZONE).plusMonths(6))
                .build());

        CustomerDevice d4 = deviceRepository.save(CustomerDevice.builder()
                .customer(cust2).brand(canon).category(printerCat)
                .deviceName("Canon LBP 2900")
                .model("LBP-2900-VN")
                .serialNumber("SN-CN-2900-7721")
                .purchaseDate(LocalDate.now(BusinessTime.ZONE).minusMonths(15))
                .warrantyEndDate(LocalDate.now(BusinessTime.ZONE).minusMonths(3))
                .build());

        OffsetDateTime now = OffsetDateTime.now(BusinessTime.ZONE);

        // Phiếu 1: DELIVERED (Đã hoàn tất, có doanh thu & thời gian xử lý)
        OffsetDateTime submitted1 = now.minusMonths(2).minusHours(36);
        RepairRequest r1 = requestRepository.save(RepairRequest.builder()
                .requestCode(RequestCodes.format(submitted1, requestRepository.nextRequestSequence()))
                .customer(cust1).device(d2).technician(tech)
                .issueDescription("Pin tụt nhanh bất thường và máy nóng khi sạc.")
                .severity(Severity.HIGH)
                .inspectionResult("Pin chai còn 48% dung lượng thiết kế, keo tản nhiệt khô.")
                .rootCause("Hao mòn pin theo chu kỳ sạc sau hơn 2 năm sử dụng.")
                .warrantyStatus(WarrantyStatus.OUT_OF_WARRANTY)
                .estimatedCost(new BigDecimal("1850000"))
                .quoteStatus(QuoteStatus.ACCEPTED)
                .status(RequestStatus.DELIVERED)
                .createdAt(submitted1)
                .completedAt(now.minusMonths(2).minusHours(12))
                .build());
        addLog(r1, cust1, RequestStatus.PENDING, "Khách hàng gửi yêu cầu sửa chữa.", r1.getCreatedAt());
        addLog(r1, tech, RequestStatus.QUOTED, "Báo giá thay pin chính hãng 1.850.000đ + vệ sinh keo tản nhiệt.", r1.getCreatedAt().plusHours(4));
        addLog(r1, cust1, RequestStatus.IN_PROGRESS, "Khách hàng đồng ý báo giá.", r1.getCreatedAt().plusHours(6));
        addLog(r1, tech, RequestStatus.COMPLETED, "Đã thay pin mới và kiểm tra stress-test ổn định.", r1.getCompletedAt());
        addLog(r1, tech, RequestStatus.DELIVERED, "Đã bàn giao máy cho khách cùng phiếu bảo hành linh kiện 6 tháng.", r1.getCompletedAt().plusHours(5));

        // Phiếu 2: COMPLETED (Đã sửa xong, chờ bàn giao)
        OffsetDateTime submitted2 = now.minusMonths(1).minusHours(20);
        RepairRequest r2 = requestRepository.save(RepairRequest.builder()
                .requestCode(RequestCodes.format(submitted2, requestRepository.nextRequestSequence()))
                .customer(cust2).device(d4).technician(tech)
                .issueDescription("Máy in thường xuyên kẹt giấy ở khay kéo và in mờ nửa trang.")
                .severity(Severity.MEDIUM)
                .inspectionResult("Rách bao lụa sấy và mòn quả đào kéo giấy.")
                .rootCause("Linh kiện cơ học hao mòn sau thời gian dài in ấn cường độ cao.")
                .warrantyStatus(WarrantyStatus.OUT_OF_WARRANTY)
                .estimatedCost(new BigDecimal("650000"))
                .quoteStatus(QuoteStatus.ACCEPTED)
                .status(RequestStatus.COMPLETED)
                .createdAt(submitted2)
                .completedAt(now.minusMonths(1).minusHours(4))
                .build());
        addLog(r2, cust2, RequestStatus.PENDING, "Khách gửi phiếu kiểm tra lỗi kẹt giấy.", r2.getCreatedAt());
        addLog(r2, tech, RequestStatus.QUOTED, "Báo giá thay bao lụa sấy + quả đào kéo giấy: 650.000đ.", r2.getCreatedAt().plusHours(3));
        addLog(r2, cust2, RequestStatus.IN_PROGRESS, "Đồng ý sửa, làm sớm giúp mình nhé.", r2.getCreatedAt().plusHours(5));
        addLog(r2, tech, RequestStatus.COMPLETED, "Đã thay cụm sấy, in thử 20 trang sắc nét không kẹt.", r2.getCompletedAt());

        // Phiếu 3: QUOTED (Đang chờ khách hàng 1 duyệt báo giá)
        OffsetDateTime submitted3 = now.minusDays(2);
        RepairRequest r3 = requestRepository.save(RepairRequest.builder()
                .requestCode(RequestCodes.format(submitted3, requestRepository.nextRequestSequence()))
                .customer(cust1).device(d1).technician(tech)
                .issueDescription("Màn hình xuất hiện sọc xanh mảnh bên cạnh phải khi tăng độ sáng.")
                .severity(Severity.CRITICAL)
                .inspectionResult("Lỗi cáp hiển thị OLED nguyên bản, máy không có dấu hiệu cấn móp hay vào nước.")
                .rootCause("Lỗi phần cứng tấm nền hiển thị từ nhà sản xuất.")
                .warrantyStatus(WarrantyStatus.IN_WARRANTY)
                .estimatedCost(BigDecimal.ZERO)
                .quoteStatus(QuoteStatus.PENDING_APPROVAL)
                .status(RequestStatus.QUOTED)
                .createdAt(submitted3)
                .build());
        addLog(r3, cust1, RequestStatus.PENDING, "Khách hàng gửi yêu cầu kiểm tra màn hình.", r3.getCreatedAt());
        addLog(r3, tech, RequestStatus.QUOTED, "Đủ điều kiện bảo hành miễn phí 0đ. Vui lòng xác nhận để tiến hành thay màn hình chính hãng.", r3.getCreatedAt().plusHours(5));

        // Phiếu 4: IN_PROGRESS (Đang sửa)
        OffsetDateTime submitted4 = now.minusDays(1);
        RepairRequest r4 = requestRepository.save(RepairRequest.builder()
                .requestCode(RequestCodes.format(submitted4, requestRepository.nextRequestSequence()))
                .customer(cust2).device(d3).technician(tech)
                .issueDescription("Cổng sạc Type-C lúc nhận lúc không, không kích hoạt được sạc siêu nhanh.")
                .severity(Severity.HIGH)
                .inspectionResult("Chân tiếp xúc cổng sạc bị oxy hóa nhẹ, bo mạch sạc chập chờn.")
                .rootCause("Bụi ẩm tích tụ lâu ngày tại cổng sạc.")
                .warrantyStatus(WarrantyStatus.OUT_OF_WARRANTY)
                .estimatedCost(new BigDecimal("920000"))
                .quoteStatus(QuoteStatus.ACCEPTED)
                .status(RequestStatus.IN_PROGRESS)
                .createdAt(submitted4)
                .build());
        addLog(r4, cust2, RequestStatus.PENDING, "Khách gửi máy kiểm tra lỗi sạc chập chờn.", r4.getCreatedAt());
        addLog(r4, tech, RequestStatus.QUOTED, "Báo giá thay cụm bo sạc chính hãng: 920.000đ.", r4.getCreatedAt().plusHours(2));
        addLog(r4, cust2, RequestStatus.IN_PROGRESS, "Khách hàng đồng ý thay cụm bo sạc.", r4.getCreatedAt().plusHours(3));

        // Phiếu 5: PENDING (Mới gửi, chờ KTV tiếp nhận & báo giá)
        OffsetDateTime submitted5 = now.minusHours(3);
        RepairRequest r5 = requestRepository.save(RepairRequest.builder()
                .requestCode(RequestCodes.format(submitted5, requestRepository.nextRequestSequence()))
                .customer(cust1).device(d2)
                .issueDescription("Quạt tản nhiệt kêu rè lớn và bàn phím liệt phím Space.")
                .severity(Severity.MEDIUM)
                .quoteStatus(QuoteStatus.NOT_QUOTED)
                .status(RequestStatus.PENDING)
                .createdAt(submitted5)
                .build());
        addLog(r5, cust1, RequestStatus.PENDING, "Khách hàng vừa gửi yêu cầu sửa chữa.", r5.getCreatedAt());

        log.info("Hoàn tất khởi tạo dữ liệu mẫu! Tech: tech@techcare.vn / 123456 | Customer: khach1@gmail.com / 123456");
    }

    private void addLog(RepairRequest req, User actor, RequestStatus status, String note, OffsetDateTime time) {
        logRepository.save(RepairStatusLog.builder()
                .request(req)
                .updatedBy(actor)
                .status(status)
                .note(note)
                .createdAt(time)
                .build());
    }
}
