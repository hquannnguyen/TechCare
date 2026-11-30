package com.warranty.system.dto.response;

import lombok.*;
import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OverviewStatisticsResponse {
    private long totalRequests;
    private long completedRequests;
    private long pendingRequests;
    private long inProgressRequests;
    private Double avgProcessingHours;
    private BigDecimal totalAcceptedCost;
}
