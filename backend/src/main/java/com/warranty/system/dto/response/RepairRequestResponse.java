package com.warranty.system.dto.response;

import com.warranty.system.entity.enums.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RepairRequestResponse {
    private Long id;
    private String requestCode;

    private Long customerId;
    private String customerName;
    private String customerPhone;
    private String customerEmail;

    private CustomerDeviceResponse device;

    private Long technicianId;
    private String technicianName;

    private String issueDescription;
    private Severity severity;

    private String inspectionResult;
    private String rootCause;
    private WarrantyStatus warrantyStatus;
    private BigDecimal estimatedCost;
    private RepairCosts costs;
    private QuoteStatus quoteStatus;
    private RequestStatus status;

    private OffsetDateTime createdAt;
    private OffsetDateTime completedAt;
    private OffsetDateTime updatedAt;

    private List<RepairStatusLogResponse> statusLogs;
}
