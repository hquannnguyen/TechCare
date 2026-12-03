package com.warranty.system.repository;

import com.warranty.system.entity.RepairRequest;
import com.warranty.system.entity.enums.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface RepairRequestRepository extends JpaRepository<RepairRequest, Long>, JpaSpecificationExecutor<RepairRequest> {

    List<RepairRequest> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    List<RepairRequest> findByCustomerIdAndStatusOrderByCreatedAtDesc(Long customerId, RequestStatus status);

    interface DeviceHistory {
        Long getDeviceId();
        String getOpenCode();
    }

    @Query(value = """
            SELECT device_id AS "deviceId",
                   MAX(request_code) FILTER (WHERE status IN ('PENDING','QUOTED','IN_PROGRESS','COMPLETED')) AS "openCode"
            FROM repair_requests WHERE customer_id = :customerId GROUP BY device_id
            """, nativeQuery = true)
    List<DeviceHistory> deviceHistory(@Param("customerId") Long customerId);

    boolean existsByDeviceId(Long deviceId);

    boolean existsByDeviceIdAndStatusIn(Long deviceId, java.util.Collection<RequestStatus> statuses);
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from RepairRequest r where r.id = :id")
    java.util.Optional<RepairRequest> findLockedById(@Param("id") Long id);
    @Query(value = "SELECT nextval('repair_request_code_seq')", nativeQuery = true)
    long nextRequestSequence();

    @Query(value = """
        SELECT
            COUNT(*) AS total_requests,
            COUNT(*) FILTER (WHERE status IN ('COMPLETED', 'DELIVERED')) AS completed_requests,
            COUNT(*) FILTER (WHERE status = 'PENDING') AS pending_requests,
            COUNT(*) FILTER (WHERE status = 'IN_PROGRESS') AS in_progress_requests,
            ROUND(
                (AVG(EXTRACT(EPOCH FROM (completed_at - created_at)) / 3600.0)
                    FILTER (WHERE completed_at IS NOT NULL))::numeric, 2
            ) AS avg_processing_hours,
            COALESCE(SUM(estimated_cost) FILTER (WHERE quote_status = 'ACCEPTED'), 0) AS total_accepted_cost
        FROM repair_requests
        """, nativeQuery = true)
    List<Object[]> getOverviewStatisticsRaw();

    @Query(value = """
        SELECT
            EXTRACT(MONTH FROM created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::INT AS month,
            COUNT(*) AS total_requests,
            COUNT(*) FILTER (WHERE status IN ('COMPLETED', 'DELIVERED')) AS completed_requests,
            COALESCE(SUM(estimated_cost) FILTER (WHERE quote_status = 'ACCEPTED'), 0) AS accepted_revenue
        FROM repair_requests
        WHERE EXTRACT(YEAR FROM created_at AT TIME ZONE 'Asia/Ho_Chi_Minh') = :year
        GROUP BY EXTRACT(MONTH FROM created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')
        ORDER BY month ASC
        """, nativeQuery = true)
    List<Object[]> getMonthlyStatisticsRaw(@Param("year") int year);
}
