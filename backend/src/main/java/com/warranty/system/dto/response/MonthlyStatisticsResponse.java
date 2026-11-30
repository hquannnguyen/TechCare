package com.warranty.system.dto.response;

import lombok.*;
import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MonthlyStatisticsResponse {
    private int month;
    private long totalRequests;
    private long completedRequests;
    private BigDecimal acceptedRevenue;
}
