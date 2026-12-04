package com.warranty.system.service;

import com.warranty.system.config.BusinessTime;
import com.warranty.system.dto.request.CustomerDeviceRequest;
import com.warranty.system.dto.response.CustomerDeviceResponse;
import com.warranty.system.entity.Brand;
import com.warranty.system.entity.CustomerDevice;
import com.warranty.system.entity.DeviceCategory;
import com.warranty.system.entity.User;
import com.warranty.system.exception.BusinessException;
import com.warranty.system.exception.DuplicateResourceException;
import com.warranty.system.exception.ResourceNotFoundException;
import com.warranty.system.mapper.DtoMapper;
import com.warranty.system.repository.*;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CustomerDeviceService {

    private final CustomerDeviceRepository deviceRepository;
    private final UserRepository userRepository;
    private final BrandRepository brandRepository;
    private final DeviceCategoryRepository categoryRepository;
    private final RepairRequestRepository repairRequestRepository;
    private final DtoMapper dtoMapper;

    @Transactional(readOnly = true)
    public List<CustomerDeviceResponse> getMyDevices(Long customerId) {
        var history = repairRequestRepository.deviceHistory(customerId).stream()
                .collect(java.util.stream.Collectors.toMap(RepairRequestRepository.DeviceHistory::getDeviceId, row -> row));
        return deviceRepository.findByCustomerIdOrderByCreatedAtDesc(customerId)
                .stream()
                .map(device -> {
                    CustomerDeviceResponse response = dtoMapper.toDeviceResponse(device);
                    var row = history.get(device.getId());
                    response.setHasRequests(row != null);
                    response.setOpenRequestCode(row == null ? null : row.getOpenCode());
                    return response;
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CustomerDeviceResponse> searchAllDevices(String serialNumber, Long customerId, Long categoryId) {
        Specification<CustomerDevice> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (StringUtils.hasText(serialNumber)) {
                predicates.add(cb.like(cb.lower(root.get("serialNumber")), LiteralSearch.contains(serialNumber), '!'));
            }
            if (customerId != null) {
                predicates.add(cb.equal(root.get("customer").get("id"), customerId));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return deviceRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(dtoMapper::toDeviceResponse)
                .toList();
    }

    @Transactional
    public CustomerDeviceResponse createDevice(Long customerId, CustomerDeviceRequest req) {
        validateDates(req);
        String serial = req.getSerialNumber().trim().toUpperCase();
        if (deviceRepository.existsBySerialNumberIgnoreCase(serial)) {
            throw new DuplicateResourceException("SERIAL_EXISTS", "serialNumber", "Số serial '" + serial + "' đã được đăng ký cho một thiết bị khác trong hệ thống.");
        }

        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản khách hàng"));
        Brand brand = brandRepository.findById(req.getBrandId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hãng sản xuất"));
        DeviceCategory category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy loại thiết bị"));

        CustomerDevice saved = deviceRepository.save(CustomerDevice.builder()
                .customer(customer)
                .brand(brand)
                .category(category)
                .deviceName(req.getDeviceName().trim())
                .model(req.getModel().trim())
                .serialNumber(serial)
                .purchaseDate(req.getPurchaseDate())
                .warrantyEndDate(req.getWarrantyEndDate())
                .build());

        return dtoMapper.toDeviceResponse(saved);
    }

    @Transactional
    public CustomerDeviceResponse updateDevice(Long customerId, Long deviceId, CustomerDeviceRequest req) {
        validateDates(req);
        CustomerDevice device = deviceRepository.findLockedById(deviceId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thiết bị với ID: " + deviceId));

        if (!device.getCustomer().getId().equals(customerId)) {
            throw new AccessDeniedException("Bạn không có quyền chỉnh sửa thiết bị của khách hàng khác.");
        }

        if (repairRequestRepository.existsByDeviceId(deviceId)) {
            throw new DuplicateResourceException("DEVICE_HAS_HISTORY", null, "Thiết bị đã có lịch sử sửa chữa, không thể thay đổi thông tin.");
        }
        if (req.getExpectedVersion() != null && req.getExpectedVersion() != device.getVersion()) {
            throw new DuplicateResourceException("DEVICE_CHANGED", null,
                    "Thiết bị đã được cập nhật ở nơi khác. Hãy tải thông tin mới nhất trước khi lưu lại.");
        }
        String serial = req.getSerialNumber().trim().toUpperCase();
        if (deviceRepository.existsBySerialNumberIgnoreCaseAndIdNot(serial, deviceId)) {
            throw new DuplicateResourceException("SERIAL_EXISTS", "serialNumber", "Số serial '" + serial + "' đã được đăng ký cho một thiết bị khác trong hệ thống.");
        }

        Brand brand = brandRepository.findById(req.getBrandId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy hãng sản xuất"));
        DeviceCategory category = categoryRepository.findById(req.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy loại thiết bị"));

        device.setBrand(brand);
        device.setCategory(category);
        device.setDeviceName(req.getDeviceName().trim());
        device.setModel(req.getModel().trim());
        device.setSerialNumber(serial);
        device.setPurchaseDate(req.getPurchaseDate());
        device.setWarrantyEndDate(req.getWarrantyEndDate());

        return dtoMapper.toDeviceResponse(deviceRepository.saveAndFlush(device));
    }

    @Transactional
    public void deleteDevice(Long customerId, Long deviceId) {
        CustomerDevice device = deviceRepository.findLockedById(deviceId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thiết bị với ID: " + deviceId));

        if (!device.getCustomer().getId().equals(customerId)) {
            throw new AccessDeniedException("Bạn không có quyền xóa thiết bị của khách hàng khác.");
        }

        if (repairRequestRepository.existsByDeviceId(deviceId)) {
            throw new DuplicateResourceException("DEVICE_HAS_HISTORY", null, "Không thể xóa thiết bị này vì đã có phiếu yêu cầu sửa chữa liên kết.");
        }

        deviceRepository.delete(device);
    }

    private void validateDates(CustomerDeviceRequest req) {
        if (req.getPurchaseDate().isAfter(java.time.LocalDate.now(BusinessTime.ZONE))) throw new BusinessException("VALIDATION_ERROR", "purchaseDate", "Ngày mua không được sau ngày hiện tại.");
        if (req.getWarrantyEndDate().isBefore(req.getPurchaseDate())) {
            throw new BusinessException("VALIDATION_ERROR", "warrantyEndDate", "Ngày hết hạn bảo hành không được nhỏ hơn ngày mua thiết bị.");
        }
    }
}
