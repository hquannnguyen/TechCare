package com.warranty.system.repository;

import com.warranty.system.entity.RepairStatusLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RepairStatusLogRepository extends JpaRepository<RepairStatusLog, Long> {
    List<RepairStatusLog> findByRequestIdOrderByCreatedAtAscIdAsc(Long requestId);
}
