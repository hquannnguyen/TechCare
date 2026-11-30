package com.warranty.system.repository;

import com.warranty.system.entity.RepairAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface RepairAttachmentRepository extends JpaRepository<RepairAttachment, Long> {
    List<RepairAttachment> findByRequestIdOrderByIdAsc(Long requestId);
    Optional<RepairAttachment> findByIdAndRequestId(Long id, Long requestId);
}
