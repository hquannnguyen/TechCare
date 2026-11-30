package com.warranty.system.service;

import com.warranty.system.dto.response.MonthlyStatisticsResponse;
import com.warranty.system.dto.response.OverviewStatisticsResponse;
import com.warranty.system.repository.RepairRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

@Service
@RequiredArgsConstructor
public class StatisticsService {

    private final RepairRequestRepository repairRequestRepository;

    @Transactional(readOnly = true)
    public OverviewStatisticsResponse getOverview() {
        List<Object[]> rows = repairRequestRepository.getOverviewStatisticsRaw();
        if (rows == null || rows.isEmpty()) {
            return OverviewStatisticsResponse.builder()
                    .totalRequests(0)
                    .completedRequests(0)
                    .pendingRequests(0)
                    .inProgressRequests(0)
                    .avgProcessingHours(0.0)
                    .totalAcceptedCost(BigDecimal.ZERO)
                    .build();
        }
        Object[] row = rows.get(0);
        return OverviewStatisticsResponse.builder()
                .totalRequests(toLong(row[0]))
                .completedRequests(toLong(row[1]))
                .pendingRequests(toLong(row[2]))
                .inProgressRequests(toLong(row[3]))
                .avgProcessingHours(row[4] == null ? null : toDouble(row[4]))
                .totalAcceptedCost(toBigDecimal(row[5]))
                .build();
    }

    @Transactional(readOnly = true)
    public List<MonthlyStatisticsResponse> getMonthly(int year) {
        List<Object[]> raw = repairRequestRepository.getMonthlyStatisticsRaw(year);
        Map<Integer, MonthlyStatisticsResponse> byMonth = new HashMap<>();
        for (Object[] row : raw) {
            int m = ((Number) row[0]).intValue();
            byMonth.put(m, MonthlyStatisticsResponse.builder()
                    .month(m)
                    .totalRequests(toLong(row[1]))
                    .completedRequests(toLong(row[2]))
                    .acceptedRevenue(toBigDecimal(row[3]))
                    .build());
        }

        List<MonthlyStatisticsResponse> result = new ArrayList<>(12);
        for (int m = 1; m <= 12; m++) {
            result.add(byMonth.getOrDefault(m, MonthlyStatisticsResponse.builder()
                    .month(m)
                    .totalRequests(0)
                    .completedRequests(0)
                    .acceptedRevenue(BigDecimal.ZERO)
                    .build()));
        }
        return result;
    }

    private long toLong(Object v) {
        return v == null ? 0L : ((Number) v).longValue();
    }

    private double toDouble(Object v) {
        return v == null ? 0.0 : ((Number) v).doubleValue();
    }

    private BigDecimal toBigDecimal(Object v) {
        if (v == null) return BigDecimal.ZERO;
        if (v instanceof BigDecimal bd) return bd;
        return new BigDecimal(v.toString());
    }
}
