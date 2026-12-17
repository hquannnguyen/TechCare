package com.warranty.system.service;

import com.warranty.system.config.BusinessTime;
import com.warranty.system.dto.request.CreateRepairRequestDto;
import com.warranty.system.dto.request.QuoteRequestDto;
import com.warranty.system.dto.request.QuoteResponseDto;
import com.warranty.system.dto.request.UpdateStatusRequestDto;
import com.warranty.system.dto.response.RepairRequestResponse;
import com.warranty.system.entity.*;
import com.warranty.system.entity.enums.*;
import com.warranty.system.exception.BusinessException;
import com.warranty.system.exception.DuplicateResourceException;
import com.warranty.system.exception.ResourceNotFoundException;
import com.warranty.system.mapper.DtoMapper;
import com.warranty.system.repository.*;
import com.warranty.system.security.CustomUserDetails;
import com.warranty.system.dto.request.PartInput;
import com.warranty.system.dto.response.RepairCosts;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RepairRequestService {

    private final RepairRequestRepository requestRepository;
    private final RepairStatusLogRepository logRepository;
    private final CustomerDeviceRepository deviceRepository;
    private final UserRepository userRepository;
    private final DtoMapper dtoMapper;
    private final RepairAttachmentService attachmentService;
    private final NotificationService notificationService;

    @Transactional
    public RepairRequestResponse createRequest(Long customerId, CreateRepairRequestDto dto) {
        return createRequest(customerId, dto, List.of());
    }

    @Transactional
    public RepairRequestResponse createRequest(Long customerId, CreateRepairRequestDto dto,
            List<org.springframework.web.multipart.MultipartFile> files) {
        User customer = userRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản khách hàng"));
        CustomerDevice device = deviceRepository.findLockedById(dto.getDeviceId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thiết bị đã chọn"));

        if (!device.getCustomer().getId().equals(customerId)) {
            throw new AccessDeniedException("Bạn chỉ có thể gửi yêu cầu sửa chữa cho thiết bị thuộc sở hữu của mình.");
        }

        if (requestRepository.existsByDeviceIdAndStatusIn(device.getId(), List.of(RequestStatus.PENDING, RequestStatus.QUOTED, RequestStatus.IN_PROGRESS, RequestStatus.COMPLETED))) {
            throw new com.warranty.system.exception.DuplicateResourceException("OPEN_REQUEST_EXISTS", "deviceId", "Thiết bị đang có yêu cầu chưa kết thúc.");
        }
        OffsetDateTime createdAt = OffsetDateTime.now(BusinessTime.ZONE);
        RepairRequest saved = requestRepository.save(RepairRequest.builder()
                .createdAt(createdAt)
                .requestCode(RequestCodes.format(createdAt, requestRepository.nextRequestSequence()))
                .customer(customer)
                .device(device)
                .issueDescription(dto.getIssueDescription().trim())
                .severity(dto.getSeverity())
                .quoteStatus(QuoteStatus.NOT_QUOTED)
                .status(RequestStatus.PENDING)
                .build());

        appendLog(saved, customer, RequestStatus.PENDING, "Khách hàng gửi yêu cầu sửa chữa mới.");
        attachmentService.save(saved, files);
        notificationService.notifyNewRequest(saved);

        List<RepairStatusLog> logs = logRepository.findByRequestIdOrderByCreatedAtAscIdAsc(saved.getId());
        return dtoMapper.toRepairRequestResponse(saved, logs);
    }

    @Transactional(readOnly = true)
    public List<RepairRequestResponse> getMyRequests(Long customerId, RequestStatus status) {
        List<RepairRequest> list = (status != null)
                ? requestRepository.findByCustomerIdAndStatusOrderByCreatedAtDesc(customerId, status)
                : requestRepository.findByCustomerIdOrderByCreatedAtDesc(customerId);
        return list.stream()
                .map(r -> dtoMapper.toRepairRequestResponse(r, null))
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<RepairRequestResponse> searchRequests(String code,
                                                      String customerName,
                                                      Long categoryId,
                                                      RequestStatus status,
                                                      Pageable pageable) {
        Specification<RepairRequest> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (StringUtils.hasText(code)) {
                predicates.add(cb.like(cb.lower(root.get("requestCode")), LiteralSearch.contains(code), '!'));
            }
            if (StringUtils.hasText(customerName)) {
                String kw = LiteralSearch.contains(customerName);
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("customer").get("fullName")), kw, '!'),
                        cb.like(cb.lower(root.get("customer").get("phone")), kw, '!'),
                        cb.like(cb.lower(root.get("device").get("serialNumber")), kw, '!')
                ));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("device").get("category").get("id"), categoryId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return requestRepository.findAll(spec, pageable)
                .map(r -> dtoMapper.toRepairRequestResponse(r, null));
    }

    @Transactional(readOnly = true)
    public RepairRequestResponse getDetail(Long requestId, CustomUserDetails currentUser) {
        RepairRequest request = requestRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu sửa chữa với ID: " + requestId));

        // Chống IDOR: Khách hàng chỉ được xem phiếu của chính mình
        if (currentUser.getRole() == Role.CUSTOMER && !request.getCustomer().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("Bạn không có quyền xem phiếu sửa chữa của khách hàng khác.");
        }

        List<RepairStatusLog> logs = logRepository.findByRequestIdOrderByCreatedAtAscIdAsc(requestId);
        return dtoMapper.toRepairRequestResponse(request, logs);
    }

    @Transactional
    public RepairRequestResponse submitQuote(Long requestId, Long technicianId, QuoteRequestDto dto) {
        RepairRequest request = requestRepository.findLockedById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu sửa chữa với ID: " + requestId));

        if (request.getStatus() == RequestStatus.QUOTED) {
            throw new com.warranty.system.exception.DuplicateResourceException("CONCURRENT_UPDATE", null, "Phiếu đã có báo giá. Vui lòng xem lại thông tin mới nhất.");
        }
        if (request.getStatus() != RequestStatus.PENDING) {
            throw new BusinessException("INVALID_STATE", null, "Chỉ có thể tiếp nhận và lập báo giá cho phiếu đang ở trạng thái 'Chờ tiếp nhận' (PENDING).");
        }

        User technician = userRepository.findById(technicianId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản kỹ thuật viên"));

        if (dto.getWarrantyStatus() == WarrantyStatus.IN_WARRANTY && request.getDevice().getWarrantyEndDate().isBefore(java.time.LocalDate.now(BusinessTime.ZONE))) {
            throw new BusinessException("VALIDATION_ERROR", "warrantyStatus", "Thiết bị đã hết thời hạn bảo hành. Vui lòng kiểm tra lại báo giá.");
        }
        request.setTechnician(technician);
        request.setInspectionResult(dto.getInspectionResult().trim());
        request.setRootCause(dto.getRootCause().trim());
        request.setWarrantyStatus(dto.getWarrantyStatus());
        request.setEstimatedCost(dto.getEstimatedCost());
        request.setLaborCost(dto.getEstimatedCost());
        request.setQuoteStatus(QuoteStatus.PENDING_APPROVAL);
        request.setStatus(RequestStatus.QUOTED);

        RepairRequest saved = requestRepository.save(request);
        String logNote = StringUtils.hasText(dto.getNote())
                ? dto.getNote().trim()
                : String.format("Kỹ thuật viên đã kiểm tra và gửi báo giá dự kiến %s VNĐ (%s).",
                    dto.getEstimatedCost().toPlainString(),
                    dto.getWarrantyStatus() == WarrantyStatus.IN_WARRANTY ? "Trong bảo hành" : "Không thuộc phạm vi bảo hành");

        appendLog(saved, technician, RequestStatus.QUOTED, logNote);
        notificationService.notifyQuoteSubmitted(saved);

        List<RepairStatusLog> logs = logRepository.findByRequestIdOrderByCreatedAtAscIdAsc(requestId);
        return dtoMapper.toRepairRequestResponse(saved, logs);
    }

    @Transactional
    public RepairRequestResponse respondToQuote(Long requestId, Long customerId, QuoteResponseDto dto) {
        RepairRequest request = requestRepository.findLockedById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu sửa chữa với ID: " + requestId));

        if (!request.getCustomer().getId().equals(customerId)) {
            throw new AccessDeniedException("Bạn không có quyền phản hồi báo giá cho phiếu của khách hàng khác.");
        }

        if (request.getStatus() != RequestStatus.QUOTED || request.getQuoteStatus() != QuoteStatus.PENDING_APPROVAL) {
            throw new BusinessException("INVALID_STATE", null, "Phiếu sửa chữa hiện không ở trạng thái chờ duyệt báo giá.");
        }

        User customer = request.getCustomer();
        boolean accepted = "ACCEPT".equalsIgnoreCase(dto.getAction());

        if (accepted) {
            request.setQuoteStatus(QuoteStatus.ACCEPTED);
            request.setStatus(RequestStatus.IN_PROGRESS);
            String note = StringUtils.hasText(dto.getNote())
                    ? dto.getNote().trim()
                    : "Khách hàng đồng ý báo giá và xác nhận tiến hành sửa chữa.";
            appendLog(request, customer, RequestStatus.IN_PROGRESS, note);
        } else {
            request.setQuoteStatus(QuoteStatus.REJECTED);
            request.setStatus(RequestStatus.CANCELLED);
            String note = StringUtils.hasText(dto.getNote())
                    ? dto.getNote().trim()
                    : "Khách hàng từ chối báo giá. Phiếu sửa chữa được hủy.";
            appendLog(request, customer, RequestStatus.CANCELLED, note);
        }

        RepairRequest saved = requestRepository.save(request);
        notificationService.notifyQuoteResponded(saved, accepted);
        List<RepairStatusLog> logs = logRepository.findByRequestIdOrderByCreatedAtAscIdAsc(requestId);
        return dtoMapper.toRepairRequestResponse(saved, logs);
    }

    @Transactional
    public RepairRequestResponse updateProgressStatus(Long requestId, Long technicianId, UpdateStatusRequestDto dto) {
        RepairRequest request = requestRepository.findLockedById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu sửa chữa với ID: " + requestId));

        User technician = userRepository.findById(technicianId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản kỹ thuật viên"));

        RequestStatus current = request.getStatus();
        RequestStatus next = dto.getStatus();

        // State Machine validation nghiêm ngặt: IN_PROGRESS -> COMPLETED -> DELIVERED
        if (current == RequestStatus.IN_PROGRESS && next == RequestStatus.COMPLETED) {
            if (dto.getExpectedCostVersion() != null) checkCostVersion(request, dto.getExpectedCostVersion());
            if (RepairCosts.from(request).requiresApproval()) {
                throw new BusinessException("EXTRA_COST_UNAPPROVED", null,
                        "Khách chưa duyệt chi phí phát sinh. Vui lòng kiểm tra lại bảng linh kiện.");
            }
            request.setStatus(RequestStatus.COMPLETED);
            request.setCompletedAt(OffsetDateTime.now(BusinessTime.ZONE));
        } else if (current == RequestStatus.COMPLETED && next == RequestStatus.DELIVERED) {
            request.setStatus(RequestStatus.DELIVERED);
        } else {
            throw new BusinessException("INVALID_STATE", null, String.format(
                    "Không thể chuyển trạng thái từ '%s' sang '%s'. Quy trình hợp lệ: Đang sửa (IN_PROGRESS) -> Đã sửa xong (COMPLETED) -> Đã bàn giao (DELIVERED).",
                    current.name(), next.name()));
        }

        if (request.getTechnician() == null) {
            request.setTechnician(technician);
        }

        RepairRequest saved = requestRepository.save(request);
        String defaultNote = next == RequestStatus.COMPLETED
                ? "Kỹ thuật viên đã hoàn tất sửa chữa và kiểm tra chất lượng thiết bị."
                : "Đã bàn giao thiết bị hoàn chỉnh cho khách hàng.";
        appendLog(saved, technician, next, StringUtils.hasText(dto.getNote()) ? dto.getNote().trim() : defaultNote);
        notificationService.notifyStatusUpdated(saved, next);

        List<RepairStatusLog> logs = logRepository.findByRequestIdOrderByCreatedAtAscIdAsc(requestId);
        return dtoMapper.toRepairRequestResponse(saved, logs);
    }

    private RepairRequest lockForParts(Long id) {
        var request = requestRepository.findLockedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu sửa chữa."));
        if (request.getStatus() != RequestStatus.IN_PROGRESS || request.getQuoteStatus() != QuoteStatus.ACCEPTED) {
            throw new BusinessException("INVALID_STATE", null, "Chỉ được cập nhật linh kiện khi phiếu đang sửa.");
        }
        return request;
    }

    private RepairPart partOf(RepairRequest request, Long partId) {
        return request.getParts().stream().filter(p -> partId.equals(p.getId())).findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy linh kiện trên phiếu này."));
    }

    // Compare the whole cost sheet while holding the same row lock used for completion.
    private void checkCostVersion(RepairRequest request, Long expected) {
        if (expected == null || expected != request.getCostVersion()) {
            throw new DuplicateResourceException("CONCURRENT_UPDATE", null,
                    "Bảng chi phí đã thay đổi. Vui lòng kiểm tra lại trước khi tiếp tục.");
        }
    }

    private RepairCosts recordPartsChange(RepairRequest request, Long actorId, String note) {
        request.setCostVersion(request.getCostVersion() + 1);
        request.setExtraDecision(null);
        requestRepository.flush();
        var costs = RepairCosts.from(request);
        appendLog(request, userRepository.getReferenceById(actorId), RequestStatus.IN_PROGRESS,
                note + ". Tổng chi phí " + costs.totalCost().toPlainString() + " VNĐ.");
        if (costs.requiresApproval()) {
            notificationService.notifyExtraCost(request, costs.additionalCost());
        }
        return costs;
    }

    @Transactional
    public RepairCosts addPart(Long id, PartInput input, Long expectedVersion, Long actorId) {
        var request = lockForParts(id);
        if (expectedVersion != null) checkCostVersion(request, expectedVersion);
        var part = new RepairPart(request, input.name(), input.quantity(), input.unitPrice());
        request.getParts().add(part);
        return recordPartsChange(request, actorId, "Thêm " + part.getName() + " × " + part.getQuantity()
                + ", đơn giá " + part.getUnitPrice().toPlainString() + " VNĐ");
    }

    @Transactional
    public RepairCosts changeQuantity(Long id, Long partId, int quantity, Long expectedVersion, Long actorId) {
        var request = lockForParts(id);
        checkCostVersion(request, expectedVersion);
        var part = partOf(request, partId);
        int previous = part.getQuantity();
        if (previous == quantity) return RepairCosts.from(request);
        part.setQuantity(quantity);
        return recordPartsChange(request, actorId, "Sửa " + part.getName() + " từ " + previous + " thành " + quantity);
    }

    @Transactional
    public RepairCosts removePart(Long id, Long partId, Long expectedVersion, Long actorId) {
        var request = lockForParts(id);
        checkCostVersion(request, expectedVersion);
        var part = partOf(request, partId);
        request.getParts().remove(part);
        return recordPartsChange(request, actorId, "Xóa " + part.getName() + " × " + part.getQuantity());
    }

    @Transactional
    public RepairRequestResponse respondToExtraCost(Long id, PartInput.Decision input, Long customerId) {
        var request = requestRepository.findLockedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu sửa chữa."));
        if (!request.getCustomer().getId().equals(customerId)) {
            throw new AccessDeniedException("Bạn chỉ có thể duyệt chi phí cho phiếu của mình.");
        }
        checkCostVersion(request, input.expectedVersion());
        var costs = request.getQuoteStatus() == QuoteStatus.ACCEPTED ? RepairCosts.from(request) : null;
        if (request.getStatus() != RequestStatus.IN_PROGRESS || costs == null
                || costs.approval() != QuoteStatus.PENDING_APPROVAL) {
            throw new BusinessException("INVALID_STATE", null, "Không có chi phí phát sinh đang chờ duyệt.");
        }
        request.setExtraDecision(input.accept() ? QuoteStatus.ACCEPTED : QuoteStatus.REJECTED);
        request.setCostVersion(request.getCostVersion() + 1);
        appendLog(request, request.getCustomer(), RequestStatus.IN_PROGRESS,
                (input.accept() ? "Khách đồng ý" : "Khách từ chối") + " phát sinh "
                        + costs.additionalCost().toPlainString() + " VNĐ, tổng đề xuất "
                        + costs.customerTotal().toPlainString() + " VNĐ.");
        notificationService.notifyExtraDecision(request, input.accept());
        requestRepository.flush();
        return dtoMapper.toRepairRequestResponse(request, logRepository.findByRequestIdOrderByCreatedAtAscIdAsc(id));
    }

    private void appendLog(RepairRequest request, User actor, RequestStatus status, String note) {
        logRepository.save(RepairStatusLog.builder()
                .request(request)
                .updatedBy(actor)
                .status(status)
                .note(note)
                .build());
    }

}
