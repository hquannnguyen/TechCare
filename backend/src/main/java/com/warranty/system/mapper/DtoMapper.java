package com.warranty.system.mapper;

import com.warranty.system.config.BusinessTime;
import com.warranty.system.dto.response.*;
import com.warranty.system.entity.*;
import com.warranty.system.entity.enums.QuoteStatus;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.Collections;
import java.util.List;

@Component
public class DtoMapper {

    public UserResponse toUserResponse(User u) {
        if (u == null) return null;
        return UserResponse.builder()
                .id(u.getId())
                .fullName(u.getFullName())
                .email(u.getEmail())
                .phone(u.getPhone())
                .address(u.getAddress())
                .role(u.getRole())
                .isActive(u.getIsActive())
                .createdAt(u.getCreatedAt())
                .updatedAt(u.getUpdatedAt())
                .build();
    }

    public BrandResponse toBrandResponse(Brand b) {
        return BrandResponse.builder()
                .id(b.getId())
                .name(b.getName())
                .description(b.getDescription())
                .createdAt(b.getCreatedAt())
                .version(b.getVersion())
                .build();
    }

    public DeviceCategoryResponse toCategoryResponse(DeviceCategory c) {
        return DeviceCategoryResponse.builder()
                .id(c.getId())
                .name(c.getName())
                .description(c.getDescription())
                .defaultWarrantyMonths(c.getDefaultWarrantyMonths())
                .warrantyPolicyNote(c.getWarrantyPolicyNote())
                .createdAt(c.getCreatedAt())
                .version(c.getVersion())
                .build();
    }

    public CustomerDeviceResponse toDeviceResponse(CustomerDevice d) {
        boolean underWarranty = d.getWarrantyEndDate() != null && !d.getWarrantyEndDate().isBefore(LocalDate.now(BusinessTime.ZONE));
        return CustomerDeviceResponse.builder()
                .id(d.getId())
                .customerId(d.getCustomer().getId())
                .customerName(d.getCustomer().getFullName())
                .brandId(d.getBrand().getId())
                .brandName(d.getBrand().getName())
                .categoryId(d.getCategory().getId())
                .categoryName(d.getCategory().getName())
                .deviceName(d.getDeviceName())
                .model(d.getModel())
                .serialNumber(d.getSerialNumber())
                .purchaseDate(d.getPurchaseDate())
                .warrantyEndDate(d.getWarrantyEndDate())
                .underWarranty(underWarranty)
                .createdAt(d.getCreatedAt())
                .version(d.getVersion())
                .build();
    }

    public RepairStatusLogResponse toLogResponse(RepairStatusLog l) {
        return RepairStatusLogResponse.builder()
                .id(l.getId())
                .status(l.getStatus())
                .note(l.getNote())
                .updatedById(l.getUpdatedBy().getId())
                .updatedByName(l.getUpdatedBy().getFullName())
                .updatedByRole(l.getUpdatedBy().getRole())
                .createdAt(l.getCreatedAt())
                .build();
    }

    public RepairRequestResponse toRepairRequestResponse(RepairRequest r, List<RepairStatusLog> logs) {
        List<RepairStatusLogResponse> logDtos = logs == null
                ? Collections.emptyList()
                : logs.stream().map(this::toLogResponse).toList();

        return RepairRequestResponse.builder()
                .id(r.getId())
                .requestCode(r.getRequestCode())
                .customerId(r.getCustomer().getId())
                .customerName(r.getCustomer().getFullName())
                .customerPhone(r.getCustomer().getPhone())
                .customerEmail(r.getCustomer().getEmail())
                .device(toDeviceResponse(r.getDevice()))
                .technicianId(r.getTechnician() != null ? r.getTechnician().getId() : null)
                .technicianName(r.getTechnician() != null ? r.getTechnician().getFullName() : null)
                .issueDescription(r.getIssueDescription())
                .severity(r.getSeverity())
                .inspectionResult(r.getInspectionResult())
                .rootCause(r.getRootCause())
                .warrantyStatus(r.getWarrantyStatus())
                .estimatedCost(r.getEstimatedCost())
                .costs(r.getQuoteStatus() == QuoteStatus.ACCEPTED ? RepairCosts.from(r, logs != null) : null)
                .quoteStatus(r.getQuoteStatus())
                .status(r.getStatus())
                .createdAt(r.getCreatedAt())
                .completedAt(r.getCompletedAt())
                .updatedAt(r.getUpdatedAt())
                .statusLogs(logDtos)
                .build();
    }
}
