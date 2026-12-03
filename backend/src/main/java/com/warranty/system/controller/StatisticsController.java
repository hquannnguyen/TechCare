package com.warranty.system.controller;

import com.warranty.system.dto.response.MonthlyStatisticsResponse;
import com.warranty.system.dto.response.OverviewStatisticsResponse;
import com.warranty.system.service.StatisticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Year;
import java.util.List;

@RestController
@RequestMapping("/api/statistics")
@PreAuthorize("hasRole('TECHNICIAN')")
@RequiredArgsConstructor
public class StatisticsController {

    private final StatisticsService statisticsService;

    @GetMapping("/overview")
    public ResponseEntity<OverviewStatisticsResponse> getOverview() {
        return ResponseEntity.ok(statisticsService.getOverview());
    }

    @GetMapping("/monthly")
    public ResponseEntity<List<MonthlyStatisticsResponse>> getMonthly(
            @RequestParam(required = false) Integer year) {
        int targetYear = (year != null) ? year : Year.now(com.warranty.system.config.BusinessTime.ZONE).getValue();
        if (targetYear < 2000 || targetYear > 2100) throw new com.warranty.system.exception.BusinessException("VALIDATION_ERROR", "year", "Năm phải từ 2000 đến 2100.");
        return ResponseEntity.ok(statisticsService.getMonthly(targetYear));
    }
}
